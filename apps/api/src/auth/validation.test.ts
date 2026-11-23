import { describe, expect, it } from "vitest";
import { isEmail, isOffensive, LIMITS, normalizeNickname, requireString, validatePassword } from "./validation.js";
import { luceraPois } from "@sapd/game-core";

describe("isEmail", () => {
  it("accepts the addresses the old rule accepted and refuses the rest", () => {
    for (const ok of ["a@b.it", "nome.cognome@studenti.poliba.it", "x+tag@gmail.com"]) expect(isEmail(ok)).toBe(true);
    for (const bad of ["", "a@b", "@b.it", "a@.it", "a@b.", "a b@c.it", "a@b@c.it", "a@b .it"]) expect(isEmail(bad)).toBe(false);
  });

  it("answers at once on the input that froze the API with the old regular expression", () => {
    const attack = "a@" + ".".repeat(99_900) + "@";
    const start = performance.now();
    expect(isEmail(attack)).toBe(false);
    expect(performance.now() - start).toBeLessThan(50);
    expect(isEmail("a@" + "b".repeat(LIMITS.email) + ".it")).toBe(false);
  });
});

describe("normalizeNickname", () => {
  it("keeps a normal name, collapsing spaces", () => {
    expect(normalizeNickname("  Ada   Lovelace ")).toBe("Ada Lovelace");
    expect(normalizeNickname("Niccolò")).toBe("Niccolò");
  });

  it("refuses names too short or too long, counted in characters", () => {
    expect(() => normalizeNickname("A")).toThrow(/da 2 a 20/);
    expect(() => normalizeNickname("x".repeat(21))).toThrow(/da 2 a 20/);
    expect(normalizeNickname("😀".repeat(2) + "ab")).toBe("😀😀ab");
  });

  it("refuses invisible characters that let a player pass for another", () => {
    expect(() => normalizeNickname("Ada‮ecalovol")).toThrow(/non ammessi/); // right-to-left override
    expect(() => normalizeNickname("Ad​a")).toThrow(/non ammessi/); // zero-width space
    expect(() => normalizeNickname("--")).toThrow(/lettera o un numero/);
    expect(() => normalizeNickname(42)).toThrow(/obbligatorio/);
  });
});

describe("requireString and validatePassword", () => {
  it("bound every field", () => {
    expect(() => requireString("x".repeat(LIMITS.text + 1), "campo")).toThrow(/troppo lungo/);
    expect(requireString("  ok  ", "campo")).toBe("ok");
    expect(() => validatePassword("a1".repeat(65))).toThrow(/al massimo/);
    expect(() => validatePassword("abcdefgh")).toThrow(/lettera e un numero/);
  });
});

describe("isOffensive (public ranking, open beta)", () => {
  it("catches insults however they are spelt", () => {
    for (const name of ["Cazzone", "C4zz0", "va ff an culo", "Fuuuuck", "Porco Dio", "stronzo99", "Merdà", "S!eg Heil"]) expect(isOffensive(name)).toBe(true);
    expect(() => normalizeNickname("Il Cazzaro")).toThrow(/non è ammesso/);
  });

  it("lets ordinary names and Lucera's places through", () => {
    const ordinary = [
      "Domenico",
      "Samuel",
      "Esploratrice",
      "Nazionale",
      "Trapezio",
      "Crisi",
      "Carducci",
      "Negro",
      "Bocchino",
      "Kikka",
      "Duccio",
      "Federico II",
    ];
    for (const name of [...ordinary, ...luceraPois.map((p) => p.name)]) expect(isOffensive(name), name).toBe(false);
  });
});
