// node tools/loadtest/loadtest.mjs <players> <rampSeconds> <playSeconds> <sameIp: 0|1>  (see tools/loadtest/README.md)
// Simulated phones against the local stack (nginx :8080 → API → PostgreSQL), with the game's real rules:
// each player registers, restores (GET /sync), then every ~10 s sends a stamp of the next place or an
// answer to this week's quiz, and every ~60 s opens the ranking.
import { execFile } from "node:child_process";
import { luceraContentById, luceraPois, quizWeekStart, weeklyQuestions } from "../../packages/game-core/dist/index.js";

const [players = 30, ramp = 60, play = 60, sameIp = 0] = process.argv.slice(2).map(Number);
const BASE = "http://localhost:8080/api";
const stats = new Map(); // label -> { ms: [], codes: Map }
const record = (label, ms, code) => {
  const s = stats.get(label) ?? { ms: [], codes: new Map() };
  s.ms.push(ms);
  s.codes.set(code, (s.codes.get(code) ?? 0) + 1);
  stats.set(label, s);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const uuid = () => crypto.randomUUID();

async function call(label, method, path, ip, body, token) {
  const headers = { "X-Forwarded-For": ip };
  if (body) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;
  const t = performance.now();
  try {
    const res = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(30000) });
    const data = await res.json().catch(() => ({}));
    record(label, performance.now() - t, res.status);
    return { status: res.status, data };
  } catch (e) {
    record(label, performance.now() - t, e.name === "TimeoutError" ? "timeout" : "neterr");
    return { status: 0, data: {} };
  }
}

async function player(i, endAt) {
  const ip = sameIp ? "10.0.0.1" : `10.${(i >> 8) & 255}.${i & 255}.${1 + (i % 250)}`;
  const tag = `${Date.now().toString(36)}${i}`;
  const reg = await call("register", "POST", "/auth/register", ip, {
    nickname: `Lt${tag}`.slice(0, 20),
    email: `lt-${tag}@example.com`,
    password: "carico123",
    privacyVersion: "load",
  });
  if (reg.status !== 201) return;
  const token = reg.data.accessToken;
  const playerId = reg.data.player.id;
  await call("restore GET /sync", "GET", "/sync", ip, undefined, token);
  let seq = 0,
    place = i % luceraPois.length;
  const stamped = [];
  let nextRanking = Date.now() + Math.random() * 60000;
  while (Date.now() < endAt) {
    await sleep(7000 + Math.random() * 6000);
    const now = new Date();
    let fact;
    if (stamped.length > 0 && Math.random() < 0.4) {
      const poiId = stamped[Math.floor(Math.random() * stamped.length)];
      const qs = weeklyQuestions(playerId, luceraContentById.get(poiId), quizWeekStart(now.getTime()));
      const q = qs[Math.floor(Math.random() * qs.length)];
      fact = {
        type: "quiz:answered",
        id: uuid(),
        poiId,
        questionId: q.id,
        choice: Math.floor(Math.random() * q.options.length),
        at: now.toISOString(),
        rulesVersion: 1,
      };
    } else {
      const poi = luceraPois[place++ % luceraPois.length];
      fact = { type: "poi:visited", id: uuid(), poiId: poi.id, at: now.toISOString(), rulesVersion: 1 };
      stamped.push(poi.id);
    }
    await call("POST /sync", "POST", "/sync", ip, { playerId, events: [{ seq: ++seq, fact }] }, token);
    if (Date.now() > nextRanking) {
      await call("GET /leaderboard", "GET", "/leaderboard", ip, undefined, token);
      nextRanking = Date.now() + 60000;
    }
  }
}

// Container load, sampled every 5 s.
const samples = [];
const sampler = setInterval(() => {
  execFile("docker", ["stats", "--no-stream", "--format", "{{.Name}} {{.CPUPerc}} {{.MemUsage}}"], (err, out) => {
    if (!err) samples.push(out.trim().split("\n"));
  });
}, 5000);

const start = Date.now();
const endAt = start + (ramp + play) * 1000;
const all = [];
for (let i = 0; i < players; i++) {
  all.push(sleep((ramp * 1000 * i) / players).then(() => player(i, endAt)));
}
await Promise.all(all);
clearInterval(sampler);

const pct = (a, p) => a[Math.min(a.length - 1, Math.floor((p / 100) * a.length))];
console.log(
  `\n${players} players, ${sameIp ? "same address" : "different addresses"}, ramp ${ramp}s, play ${play}s, total ${Math.round((Date.now() - start) / 1000)}s`,
);
for (const [label, s] of stats) {
  const ms = [...s.ms].sort((a, b) => a - b);
  const codes = [...s.codes].map(([c, k]) => `${c}×${k}`).join(" ");
  console.log(
    `${label.padEnd(20)} n=${String(ms.length).padStart(4)}  p50=${pct(ms, 50).toFixed(0).padStart(5)}ms  p95=${pct(ms, 95).toFixed(0).padStart(5)}ms  max=${ms.at(-1).toFixed(0).padStart(5)}ms  ${codes}`,
  );
}
const peak = {};
for (const sample of samples)
  for (const line of sample) {
    const [name, cpu, mem] = line.split(" ");
    const c = parseFloat(cpu);
    if (!peak[name] || c > peak[name].cpu) peak[name] = { cpu: c, mem };
  }
for (const [name, p] of Object.entries(peak)) console.log(`peak ${name.padEnd(20)} cpu ${p.cpu}%  mem ${p.mem}`);
