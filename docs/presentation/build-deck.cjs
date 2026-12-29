/*
 * Builds the 10-minute presentation for the final submission (Italian, like the report).
 *
 *   npm install --prefix <scratch dir> pptxgenjs@3
 *   NODE_PATH=<scratch dir>/node_modules GROUP=7 node docs/presentation/build-deck.cjs
 *
 * pptxgenjs is not a dependency of the repo: the deck is built once per submission.
 * GROUP sets the group number on the cover. If docs/presentation/beta.json exists,
 * the validation slide shows its numbers (see beta.example.json); without it the slide
 * says that the numbers come at the end of the beta, on 30 December.
 * Images in img/ are the report figures (docs/report/final/figures) rendered at 2x.
 */
const fs = require("fs");
const path = require("path");
const pptxgen = require("pptxgenjs");

const HERE = __dirname;
const IMG = (name) => path.join(HERE, "img", name);
const OUT = path.join(HERE, "presentazione-finale.pptx");
const GROUP = process.env.GROUP || "N";
const betaFile = path.join(HERE, "beta.json");
const BETA = fs.existsSync(betaFile) ? JSON.parse(fs.readFileSync(betaFile, "utf8")) : null;

// Palette of the report (style.css): navy ink, terracotta accent from Lucera's brick and stone.
const INK = "1D2A6B";
const ACC = "B8562B";
const ACC_LIGHT = "F2B79C";
const SOFT = "F3F5FB";
const TINT = "FBF1EB";
const RULE = "C9CFE3";
const TEXT = "1F2433";
const MUTED = "5B6478";
const WHITE = "FFFFFF";

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.333 x 7.5 in
pres.author = "Domenico Grasso, Samuel Piras";
pres.title = "ArtDex – Presentazione finale";
pres.subject = "Software Architecture and Design Patterns, Proposta 3";
pres.theme = { headFontFace: "Cambria", bodyFontFace: "Calibri" };

const FOOTER = "ArtDex · Software Architecture and Design Patterns · A.A. 2026/27";

pres.defineSlideMaster({
  title: "COVER",
  background: { color: INK },
  objects: [
    {
      placeholder: {
        options: { name: "title", type: "title", x: 0.7, y: 1.95, w: 6.0, h: 1.1, fontSize: 60, bold: true, color: WHITE, margin: 0, valign: "middle", align: "left" },
        text: "",
      },
    },
  ],
});

pres.defineSlideMaster({
  title: "CONTENT",
  background: { color: WHITE },
  objects: [
    {
      placeholder: {
        options: { name: "title", type: "title", x: 0.6, y: 0.4, w: 12.1, h: 0.85, fontSize: 34, bold: true, color: INK, margin: 0, valign: "middle", align: "left" },
        text: "",
      },
    },
    { text: { text: FOOTER, options: { x: 0.6, y: 7.0, w: 9.0, h: 0.3, fontSize: 10, color: MUTED, margin: 0, valign: "middle" } } },
  ],
  slideNumber: { x: 12.1, y: 7.0, w: 0.6, h: 0.3, fontSize: 10, color: MUTED, align: "right" },
});

pres.defineSlideMaster({
  title: "CLOSING",
  background: { color: INK },
  objects: [
    {
      placeholder: {
        options: { name: "title", type: "title", x: 0.7, y: 1.6, w: 7.0, h: 1.2, fontSize: 54, bold: true, color: WHITE, margin: 0, valign: "middle", align: "left" },
        text: "",
      },
    },
  ],
});

// ---------- helpers ----------
// Width and height of a PNG, from its IHDR chunk.
const pngSize = (name) => {
  const b = fs.readFileSync(IMG(name));
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
};
// Place a figure inside a box, keeping its proportions; returns the size used.
const figure = (slide, name, x, y, maxW, maxH, altText) => {
  const { w: pw, h: ph } = pngSize(name);
  let w = maxW;
  let h = (maxW * ph) / pw;
  if (h > maxH) {
    h = maxH;
    w = (maxH * pw) / ph;
  }
  slide.addImage({ path: IMG(name), x, y, w, h, altText });
  return { w, h };
};
// The logo has dark lettering: on a dark slide it sits on a white tile.
const logoTile = (slide, x, y) => {
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w: 1.2, h: 1.2, rectRadius: 0.12, fill: { color: WHITE }, line: { type: "none" }, objectName: "logo tile" });
  slide.addImage({ path: IMG("logo.png"), x: x + 0.19, y: y + 0.12, w: 0.86, h: 0.96, altText: "Logo di ArtDex" });
};
const card = (slide, x, y, w, h, fill = SOFT, name = "card") =>
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.08, fill: { color: fill }, line: { type: "none" }, objectName: name });

const text = (slide, t, opts) => slide.addText(t, { isTextBox: true, margin: 0, color: TEXT, fontSize: 16, valign: "top", ...opts });

const badge = (slide, x, y, d, label, fill = ACC, fontSize = 18) => {
  slide.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: fill }, line: { type: "none" }, objectName: `badge ${label}` });
  text(slide, String(label), { x, y, w: d, h: d, align: "center", valign: "middle", bold: true, color: WHITE, fontSize });
};

const stat = (slide, x, y, w, value, label, color = ACC, valueSize = 44) => {
  text(slide, value, { x, y, w, h: 0.8, fontSize: valueSize, bold: true, color, fontFace: "Cambria", valign: "bottom" });
  text(slide, label, { x, y: y + 0.88, w, h: 0.9, fontSize: 14, color: MUTED });
};

const caption = (slide, t, x, y, w) => text(slide, t, { x, y, w, h: 0.3, fontSize: 11, italic: true, color: MUTED });

const content = (section, title) => {
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: section });
  s.addText(title, { placeholder: "title" });
  return s;
};

// ---------- 1. Cover ----------
pres.addSection({ title: "Apertura" });
{
  const s = pres.addSlide({ masterName: "COVER", sectionTitle: "Apertura" });
  s.addImage({ path: IMG("fortezza.jpg"), x: 7.333, y: 0, w: 6.0, h: 7.5, sizing: { type: "cover", w: 6.0, h: 7.5 }, altText: "La Fortezza svevo-angioina di Lucera sul colle Albano" });
  s.addShape(pres.shapes.RECTANGLE, { x: 7.333, y: 7.0, w: 6.0, h: 0.5, fill: { color: "000000", transparency: 45 }, line: { type: "none" }, objectName: "credit backdrop" });
  text(s, "La Fortezza svevo-angioina di Lucera. Foto: Biagiofg, CC BY-SA 4.0, Wikimedia Commons", { x: 7.55, y: 7.0, w: 5.6, h: 0.5, fontSize: 10, color: WHITE, valign: "middle" });
  logoTile(s, 0.7, 0.6);
  s.addText("ArtDex", { placeholder: "title" });
  text(s, "Un serious game basato sulla posizione per i beni culturali di Lucera", { x: 0.7, y: 3.15, w: 6.2, h: 0.95, fontSize: 22, color: WHITE });
  text(s, "Architettura offline-first ed elaborazione di eventi di geofence", { x: 0.7, y: 4.15, w: 6.2, h: 0.45, fontSize: 16, italic: true, color: ACC_LIGHT });
  text(
    s,
    [
      { text: `Gruppo ${GROUP} · Domenico Grasso (portavoce) · Samuel Piras`, options: { bold: true, breakLine: true } },
      { text: "Software Architecture and Design Patterns · Proposta 3 · A.A. 2026/27", options: { breakLine: true } },
      { text: "Politecnico di Bari · Prof.ssa Marina Mongiello" },
    ],
    { x: 0.7, y: 5.55, w: 6.3, h: 1.1, fontSize: 14, color: "D9DDF0", paraSpaceAfter: 4 },
  );
  s.addNotes(
    "[0:30] Presentiamo ArtDex, la nostra soluzione alla Proposta 3: un gioco su smartphone per scoprire il patrimonio di Lucera. " +
      "Il giocatore cammina per la città, raggiunge un monumento e lo timbra in un passaporto digitale; legge la sua storia e risponde a due domande a settimana. " +
      "In questi dieci minuti non elenchiamo le funzioni: mostriamo le due scelte architetturali che il gioco impone, come le abbiamo giustificate e come le abbiamo verificate, anche con una beta pubblica ancora in corso.",
  );
}

// ---------- 2. Problem and drivers ----------
{
  const s = content("Apertura", "Esplorare Lucera per conoscerne la storia");
  text(
    s,
    "Raggiungere fisicamente un luogo sblocca la sua storia e un quiz; punti, timbri e classifiche premiano chi esplora. Il centro storico è il campo di gioco.",
    { x: 0.6, y: 1.55, w: 5.6, h: 1.4, fontSize: 18 },
  );
  stat(s, 0.6, 3.2, 1.7, "23", "luoghi, ognuno con storia e foto");
  stat(s, 2.55, 3.2, 1.7, "230", "domande, 2 a settimana per luogo");
  stat(s, 4.5, 3.2, 1.7, "50 m", "raggio del cerchio di ogni luogo");
  text(s, "Il corso valuta l'architettura e la sua giustificazione, non il numero di funzioni: per questo il perimetro esclude squadre e missioni.", {
    x: 0.6, y: 5.55, w: 5.6, h: 1.0, fontSize: 14, italic: true, color: MUTED,
  });

  text(s, "Due driver architetturali", { x: 6.9, y: 1.55, w: 5.8, h: 0.5, fontSize: 22, bold: true, color: INK, fontFace: "Cambria" });
  const drivers = [
    ["Offline-first", "Nei vicoli e dentro le chiese la rete manca: il gioco continua senza connessione e sincronizza i progressi al ritorno, risolvendo i conflitti."],
    ["Eventi di geofence", "Posizioni rumorose diventano eventi affidabili: entrare nel cerchio di un luogo abilita il timbro e il quiz, una volta sola."],
  ];
  drivers.forEach(([title, desc], i) => {
    const y = 2.3 + i * 2.25;
    card(s, 6.9, y, 5.8, 2.0, SOFT, `driver ${i + 1}`);
    badge(s, 7.15, y + 0.3, 0.6, i + 1);
    text(s, title, { x: 8.0, y: y + 0.3, w: 4.5, h: 0.6, fontSize: 20, bold: true, color: INK, valign: "middle" });
    text(s, desc, { x: 8.0, y: y + 0.95, w: 4.5, h: 0.95, fontSize: 15 });
  });
  s.addNotes(
    "[0:50] Lucera ha un patrimonio notevole e poco visitato: fortezza svevo-angioina, anfiteatro augusteo, cattedrale. ArtDex ne fa un gioco con 23 luoghi e 230 domande. " +
      "Dalla proposta ricaviamo due driver. Primo, offline-first: nel centro storico la rete cade, e un gioco che si blocca perde il giocatore. Secondo, gli eventi di geofence: il GPS del telefono sbaglia anche di decine di metri, e dobbiamo comunque decidere in modo affidabile quando un giocatore è arrivato. " +
      "Squadre e missioni sono fuori perimetro: abbiamo scelto la profondità sui due driver invece del numero di funzioni.",
  );
}

// ---------- 3. Quality scenarios ----------
pres.addSection({ title: "Requisiti e metodo" });
{
  const s = content("Requisiti e metodo", "Gli scenari di qualità guidano le scelte");
  const qs = [
    ["QS1", "Disponibilità offline", "0 fatti persi o duplicati; conferma entro 1 minuto dal ritorno della rete", "A, A"],
    ["QS2", "Integrità sotto ritrasmissioni", "Punti identici dopo N ritrasmissioni; 0 doppioni", "A, A"],
    ["QS3", "Correttezza del geofence", "0 ingressi ripetuti entro 15 m; 0 timbri con errore > 35 m", "A, A"],
    ["QS4", "Arbitraggio tra dispositivi", "1 sola risposta contata; nessuno stallo sotto concorrenza", "A, A"],
    ["QS5", "Adattabilità della piattaforma", "Con un guscio nativo, 0 moduli di game-core modificati", "A, M"],
    ["QS6", "Riservatezza della posizione", "0 coordinate in richieste, database e log", "A, M"],
    ["QS7", "Capacità", "Classe di 30 su un Wi-Fi: 0 rifiuti, sync p95 < 100 ms", "M, M"],
    ["QS8", "Rilascio e ripristino", "Rollback con un comando; perdita di dati ≤ 1 giorno", "M, B"],
  ];
  qs.forEach(([id, name, measure, prio], i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const x = 0.6 + col * 3.15;
    const y = 1.5 + row * 2.6;
    const top = prio === "A, A";
    card(s, x, y, 2.85, 2.35, top ? TINT : SOFT, `scenario ${id}`);
    text(s, id, { x: x + 0.2, y: y + 0.18, w: 1.0, h: 0.35, fontSize: 14, bold: true, color: top ? ACC : INK, valign: "middle" });
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: x + 1.75, y: y + 0.18, w: 0.9, h: 0.35, rectRadius: 0.17, fill: { color: top ? ACC : INK }, line: { type: "none" }, objectName: `priority ${id}` });
    text(s, `(${prio})`, { x: x + 1.75, y: y + 0.18, w: 0.9, h: 0.35, fontSize: 12, bold: true, color: WHITE, align: "center", valign: "middle" });
    text(s, name, { x: x + 0.2, y: y + 0.62, w: 2.5, h: 0.62, fontSize: 15, bold: true, color: INK });
    text(s, measure, { x: x + 0.2, y: y + 1.28, w: 2.5, h: 0.95, fontSize: 14, color: TEXT });
  });
  caption(s, "Qualità di ISO/IEC 25010:2023 in scenari di sei parti (relazione, Tabella 4.4). (I, D) = importanza e difficoltà, come nell'utility tree di ATAM.", 0.6, 6.6, 12.1);
  s.addNotes(
    "[0:50] I requisiti non funzionali li abbiamo scritti come scenari di qualità in sei parti, come visto a lezione, con una misura verificabile; qui ne leggete solo la misura. " +
      "La priorità segue l'utility tree di ATAM: importanza e difficoltà. I quattro scenari ad alta importanza e alta difficoltà, in arancione, sono proprio i due driver: funzionare offline, non contare due volte un'azione ritrasmessa, non generare timbri falsi con un GPS rumoroso, arbitrare tra due telefoni dello stesso giocatore. " +
      "Adattabilità a un'altra piattaforma e privacy della posizione hanno importanza alta e difficoltà media. I requisiti sono classificati come prodotto, organizzativi, esterni e fisici, e ognuno è collegato a una caratteristica di ISO/IEC 25010:2023. Ognuno di questi scenari torna nella validazione con la sua evidenza.",
  );
}

// ---------- 4. Method ----------
{
  const s = content("Requisiti e metodo", "Decisioni scritte, verifiche automatiche");
  const phases = [
    ["19–21 ott", "Impostazione", "monorepo, CI, letteratura"],
    ["21–28 ott", "Nucleo e driver", "geofence, outbox, sync"],
    ["1–12 nov", "Consolidamento", "revisione, deploy su Azure"],
    ["13–26 nov", "Preparazione beta", "verifica sul posto, carico"],
    ["23 nov–30 dic", "Beta pubblica", "giocatori reali, consegna"],
  ];
  const x0 = 0.6;
  const step = 2.5;
  s.addShape(pres.shapes.LINE, { x: x0 + 0.95, y: 1.85, w: step * 4, h: 0, line: { color: RULE, width: 2 }, objectName: "timeline" });
  phases.forEach(([when, what, detail], i) => {
    const x = x0 + i * step;
    badge(s, x + 0.7, 1.6, 0.5, i, i === 4 ? ACC : INK, 16);
    text(s, when, { x, y: 2.2, w: 1.9, h: 0.3, fontSize: 13, bold: true, color: i === 4 ? ACC : MUTED, align: "center" });
    text(s, what, { x, y: 2.5, w: 1.9, h: 0.35, fontSize: 16, bold: true, color: INK, align: "center" });
    text(s, detail, { x, y: 2.85, w: 1.9, h: 0.6, fontSize: 14, color: TEXT, align: "center" });
  });
  const cards = [
    ["12 ADR, 42 emendamenti", "Ogni scelta con contesto, alternative e conseguenze. Una decisione che cambia si emenda, non si riscrive: la storia resta leggibile."],
    ["Pull request e CI", "Un branch per issue, Conventional Commits. A ogni PR: formattazione, lint, tipi, test e build; niente commit su main."],
    ["Agenti AI supervisionati", "Claude Code e Gemini con un contesto condiviso (AGENTS.md). Una persona approva ogni merge: human-in-the-loop."],
  ];
  cards.forEach(([title, desc], i) => {
    const x = 0.6 + i * 4.1;
    card(s, x, 3.95, 3.8, 2.6, SOFT, `method ${i + 1}`);
    text(s, title, { x: x + 0.25, y: 4.15, w: 3.3, h: 0.5, fontSize: 19, bold: true, color: INK, fontFace: "Cambria" });
    text(s, desc, { x: x + 0.25, y: 4.75, w: 3.3, h: 1.7, fontSize: 16 });
  });
  s.addNotes(
    "[0:50] Il lavoro è durato dieci settimane in cinque fasi; la beta pubblica è iniziata il 23 novembre e chiude il 30 dicembre. " +
      "Tre pratiche hanno tenuto insieme il progetto. Ogni decisione significativa è un Architecture Decision Record nel formato di Nygard: dodici ADR, che quando la decisione cambia ricevono un emendamento datato. Sono 42: l'architettura si è mossa, e il registro lo mostra. " +
      "Ogni modifica passa da una pull request con cinque controlli automatici. E abbiamo sviluppato con agenti AI, con regole condivise e sempre con una persona che approva: vedremo che senza quel contesto lo stesso strumento ha prodotto erosione.",
  );
}

// ---------- 5. C&C view ----------
pres.addSection({ title: "Architettura" });
{
  const s = content("Architettura", "Componenti e connettori");
  const fc = figure(s, "containers.png", 0.5, 1.5, 7.7, 4.9, "Vista a componenti e connettori: PWA con game-core, API NestJS con lo stesso game-core, PostgreSQL, servizi esterni");
  caption(s, "Vista C&C a livello di container (C4). Relazione, Figura 4.1.", 0.6, 1.5 + fc.h + 0.1, 7.5);
  const rows = [
    ["PWA", "React, game-core, IndexedDB, mappa offline: il gioco vive sul telefono."],
    ["API NestJS", "Lo stesso game-core, compilato: arbitro della sincronizzazione."],
    ["PostgreSQL", "Account e fatti accettati. Nessuna coordinata del giocatore."],
    ["Connettori", "HTTPS/JSON, accesso ai dati, eventi del browser (GPS, bussola)."],
  ];
  rows.forEach(([title, desc], i) => {
    const y = 1.55 + i * 1.28;
    badge(s, 8.6, y + 0.05, 0.45, i + 1, i === 3 ? INK : ACC, 14);
    text(s, title, { x: 9.25, y, w: 3.45, h: 0.4, fontSize: 17, bold: true, color: INK });
    text(s, desc, { x: 9.25, y: y + 0.4, w: 3.45, h: 0.8, fontSize: 14 });
  });
  s.addNotes(
    "[0:45] Questa è la vista a componenti e connettori, al livello dei container di C4. " +
      "Il telefono porta con sé regole, contenuti, mappa e stato: la PWA funziona da sola. Il server non è un oracolo da interrogare a ogni passo, ma un arbitro che riceve i fatti e li giudica con lo stesso codice delle regole. " +
      "Nella tassonomia di Mehta i connettori sono chiamate di procedura remote su HTTPS, accesso ai dati, eventi dal browser e il collegamento con cui l'API importa il nucleo compilato. Il server è un componente, perché calcola e ha stato; il connettore arbitro è il lock per giocatore. Notate cosa manca: le coordinate del giocatore non lasciano mai il telefono.",
  );
}

// ---------- 6. Hexagonal core ----------
{
  const s = content("Architettura", "Regole in un nucleo esagonale");
  const rows = [
    ["Porte", "LocationProvider, HeadingProvider, LocalStore, ApiClient, Clock, IdGenerator."],
    ["Adattatori", "Per il browser (GPS, Dexie, fetch) e finti per i test: le regole si provano senza telefono."],
    ["Confine verificato", "game-core compila senza tipi DOM e Node; ESLint vieta React, NestJS, Date.now(), Math.random()."],
  ];
  rows.forEach(([title, desc], i) => {
    const y = 1.55 + i * 1.45;
    badge(s, 0.6, y + 0.05, 0.5, i + 1, ACC, 16);
    text(s, title, { x: 1.3, y, w: 3.9, h: 0.42, fontSize: 18, bold: true, color: INK });
    text(s, desc, { x: 1.3, y: y + 0.45, w: 3.9, h: 0.95, fontSize: 15 });
  });
  card(s, 0.6, 5.95, 4.6, 0.8, TINT, "shared kernel");
  text(s, "Le stesse regole su client e server: shared kernel (ADR 0007).", { x: 0.8, y: 5.95, w: 4.3, h: 0.8, fontSize: 15, bold: true, color: ACC, valign: "middle" });
  const fh = figure(s, "hexagon.png", 5.5, 1.5, 7.25, 4.85, "Nucleo game-core con le sue porte, circondato dagli adattatori del browser, dei test e del server");
  caption(s, "Porte e adattatori: il nucleo non conosce la piattaforma. Relazione, Figura 4.2.", 5.6, 1.5 + fh.h + 0.1, 7.1);
  s.addNotes(
    "[0:50] Il requisito di adattabilità a un'altra piattaforma ci ha portato all'architettura esagonale, porte e adattatori. Tutte le regole stanno in game-core, TypeScript puro, che parla con l'esterno solo tramite sei porte. " +
      "Il browser fornisce gli adattatori reali; i test quelli finti, con un GPS simulato e un orologio fisso, così ogni regola è deterministica. " +
      "Il punto importante è che il confine non è una raccomandazione: è verificato a ogni pull request dal compilatore e da ESLint. E lo stesso nucleo, compilato, gira nel server: client e server non possono dare risultati diversi.",
  );
}

// ---------- 7. Geofence ----------
{
  const s = content("Architettura", "Geofence affidabili con un GPS rumoroso");
  const fg = figure(s, "geofence-states.png", 0.5, 2.0, 7.6, 4.2, "Macchina a stati per luogo: mai visto, dentro, fuori, con isteresi e filtro di accuratezza");
  caption(s, "Una macchina a stati per luogo (watchGeofences). Relazione, Figura 5.1.", 0.6, 2.0 + fg.h + 0.15, 7.5);
  stat(s, 8.6, 1.45, 4.1, "50 m", "raggio del cerchio: l'ingresso abilita timbro e quiz", ACC, 40);
  stat(s, 8.6, 3.05, 4.1, "+15 m", "isteresi: per uscire bisogna allontanarsi a 65 m", INK, 40);
  stat(s, 8.6, 4.65, 4.1, "35 m", "errore massimo accettato per timbrare", INK, 40);
  text(s, "Al primo fix nessuna uscita fittizia; tra cerchi sovrapposti sceglie una politica separata (Strategy).", { x: 8.6, y: 6.05, w: 4.1, h: 0.8, fontSize: 14, italic: true, color: MUTED });
  s.addNotes(
    "[0:50] Primo driver: trasformare posizioni rumorose in eventi affidabili. Per ogni luogo il watcher tiene una macchina a stati: mai visto, dentro, fuori. Emette un evento solo sulle transizioni. " +
      "Tre tattiche contro il rumore. Un filtro di accuratezza: con un errore stimato oltre 35 metri il timbro è disabilitato e il giocatore vede il motivo. L'isteresi: si entra a 50 metri ma si esce solo oltre 65, quindi il GPS che oscilla sul bordo non genera ingressi ripetuti. E al primo fix non si emette nessuna uscita. " +
      "Davanti alla cattedrale due cerchi si sovrappongono: la scelta del luogo è una politica separata, intercambiabile. Tutto questo è codice puro, testato con le coordinate reali.",
  );
}

// ---------- 8. Sync ----------
{
  const s = content("Architettura", "Offline-first con un server arbitro");
  figure(s, "sync-sequence.png", 0.5, 1.4, 7.5, 5.45, "Sequenza: timbro offline nell'outbox, invio al ritorno della rete, reconcile e lock per giocatore sul server");
  const rows = [
    ["Fatti immutabili", "«luogo visitato», «domanda risposta»: lo stato si deriva dai fatti, mai contatori."],
    ["Outbox sul telefono", "IndexedDB; ritenta con attese da 2 s a 5 min."],
    ["reconcile condivisa", "Idempotent Receiver: un fatto già visto è un duplicato innocuo."],
    ["Lock per giocatore", "Una sync alla volta, in una transazione sulla stessa connessione."],
  ];
  rows.forEach(([title, desc], i) => {
    const y = 1.5 + i * 1.32;
    badge(s, 8.35, y + 0.05, 0.45, i + 1, ACC, 14);
    text(s, title, { x: 9.0, y, w: 3.7, h: 0.4, fontSize: 17, bold: true, color: INK });
    text(s, desc, { x: 9.0, y: y + 0.4, w: 3.7, h: 0.85, fontSize: 14 });
  });
  s.addNotes(
    "[1:00] Secondo driver. Il giocatore non modifica uno stato: registra fatti immutabili, ho visitato questo luogo, ho risposto questo. Punti, timbri e badge si calcolano dai fatti, quindi non ci sono contatori da fondere. " +
      "Il fatto va prima nell'outbox su IndexedDB, poi parte quando c'è rete, con ritentativi e backoff. Il server esegue reconcile, la stessa funzione del client: riconosce i fatti già visti, quindi una risposta persa e ritrasmessa non conta due volte. È il pattern Idempotent Receiver. " +
      "Infine un lock per giocatore serializza le sincronizzazioni di due telefoni dello stesso account. Questo lock nasconde la storia più istruttiva del progetto, che racconto nella validazione.",
  );
}

// ---------- 9. Weak / Strong ----------
{
  const s = content("Architettura", "Disponibilità e coerenza per operazione");
  text(s, "Durante una partizione non si possono avere entrambe (CAP). Invece di sceglierne una per tutto il sistema, classifichiamo ogni operazione.", {
    x: 0.6, y: 1.45, w: 12.1, h: 0.75, fontSize: 18,
  });
  const cols = [
    {
      head: "Weak e derivate: sempre offline",
      color: ACC,
      fill: TINT,
      items: [
        ["Timbrare un luogo", "Unibile: i fatti formano un insieme che cresce soltanto"],
        ["Rispondere al quiz", "Unibile con arbitro: vince la prima risposta ricevuta dal server"],
        ["Punteggi e badge", "Derivati dai fatti accettati, con le stesse funzioni pure"],
      ],
    },
    {
      head: "Strong e solo server: decide il server",
      color: INK,
      fill: SOFT,
      items: [
        ["Completare una missione", "Accettata al più una volta, alla prima conclusione verificabile"],
        ["Sfida di squadra esclusiva", "Vince la prima conclusione valida; richiede la rete"],
        ["Classifiche", "Calcolate solo dal server; offline appaiono come possibilmente datate"],
      ],
    },
  ];
  cols.forEach((c, ci) => {
    const x = 0.6 + ci * 6.2;
    card(s, x, 2.4, 5.9, 4.0, c.fill, c.head);
    text(s, c.head, { x: x + 0.3, y: 2.55, w: 5.3, h: 0.5, fontSize: 20, bold: true, color: c.color, fontFace: "Cambria" });
    c.items.forEach(([t, d], i) => {
      const y = 3.15 + i * 1.05;
      text(s, t, { x: x + 0.3, y, w: 5.3, h: 0.38, fontSize: 16, bold: true, color: INK });
      text(s, d, { x: x + 0.3, y: y + 0.38, w: 5.3, h: 0.65, fontSize: 14 });
    });
  });
  caption(s, "Missioni e sfide sono progettate ma non realizzate: la classificazione indica già come aggiungerle. Relazione, Tabella 4.8.", 0.6, 6.55, 12.1);
  s.addNotes(
    "[0:45] Offline-first significa scegliere la disponibilità durante una partizione, ma non per tutto. Seguendo la distinzione tra operazioni Weak e Strong, classifichiamo ogni operazione. " +
      "Timbrare è unibile: due timbri dello stesso luogo da due telefoni sono lo stesso fatto. Rispondere è unibile con un arbitro: vince la prima risposta che il server riceve, e l'altra viene rifiutata con un motivo che il giocatore vede. " +
      "Le operazioni Strong, come una missione o una sfida esclusiva, richiederanno il server: non le abbiamo realizzate, ma la classificazione dice già dove andrebbero e con quale regola.",
  );
}

// ---------- 10. Patterns ----------
pres.addSection({ title: "Implementazione" });
{
  const s = content("Implementazione", "Pattern su tre livelli");
  const cols = [
    ["Stili architetturali", INK, ["Porte e adattatori (esagonale)", "Client–server", "A strati (API NestJS)", "Offline-first / local-first"]],
    ["Pattern architetturali", ACC, ["Stato derivato dai fatti", "Transactional Outbox", "Idempotent Receiver", "Server arbitro, Weak / Strong", "Shared kernel", "Pull-based deployment"]],
    ["Design pattern", INK, ["Adapter", "Strategy", "Observer", "Facade", "Specification", "Repository", "Dependency Injection"]],
  ];
  cols.forEach(([head, color, items], ci) => {
    const x = 0.6 + ci * 4.1;
    text(s, head, { x, y: 1.5, w: 3.8, h: 0.5, fontSize: 19, bold: true, color, fontFace: "Cambria" });
    items.forEach((it, i) => {
      const y = 2.15 + i * 0.63;
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w: 3.8, h: 0.5, rectRadius: 0.1, fill: { color: color === ACC ? TINT : SOFT }, line: { type: "none" }, objectName: `pattern ${it}` });
      text(s, it, { x: x + 0.2, y, w: 3.5, h: 0.5, fontSize: 15, color: TEXT, valign: "middle" });
    });
  });
  caption(s, "Il livello segue la regola del corso: è architetturale ciò che è costoso da invertire e tocca molte parti. Relazione, Tabella 5.1.", 0.6, 6.6, 12.1);
  s.addNotes(
    "[0:40] Nominiamo i pattern al loro livello di astrazione, come chiede il corso, con la sua regola pratica: è architetturale una decisione costosa da invertire che tocca molte parti. Outbox e ricevente idempotente cambiano il protocollo tra client e server, quindi sono architetturali; la Strategy di placeHere sta in una funzione, quindi è un design pattern. Gli stili: esagonale, client–server, a strati nel server, offline-first. " +
      "I pattern dei sistemi distribuiti sono il cuore del secondo driver: outbox, ricevente idempotente, server arbitro, shared kernel. " +
      "E i design pattern classici dove servono: Adapter per ogni porta, Strategy per la scelta tra cerchi sovrapposti, Observer per gli eventi di posizione, Specification per le regole come «puoi rispondere a questa domanda», usata identica da interfaccia e server, Repository per i fatti con due adattatori, PostgreSQL e memoria. La relazione li cataloga con il punto del codice e la qualità che servono.",
  );
}

// ---------- 11. Deployment ----------
{
  const s = content("Implementazione", "Dal commit alla produzione");
  const fd = figure(s, "deployment.png", 0.5, 1.5, 8.5, 4.9, "Vista di allocazione: GitHub e GHCR, VM Azure con Caddy, web, API, PostgreSQL e backup su Blob");
  caption(s, "Vista di allocazione. Relazione, Figura 4.3.", 0.6, 1.5 + fd.h + 0.1, 8.3);
  const facts = [
    ["VM Azure B2ats_v2", "2 vCPU, 1 GiB: un budget da studenti"],
    ["Caddy", "HTTPS automatico davanti a web e API"],
    ["Rilascio pull", "La VM scarica le immagini ogni 5 minuti; si torna indietro cambiando un tag"],
    ["Backup notturno", "pg_dump su Azure Blob Storage"],
  ];
  facts.forEach(([t, d], i) => {
    const y = 1.5 + i * 1.35;
    card(s, 9.3, y, 3.4, 1.22, SOFT, `fact ${t}`);
    text(s, t, { x: 9.5, y: y + 0.12, w: 3.0, h: 0.38, fontSize: 16, bold: true, color: INK });
    text(s, d, { x: 9.5, y: y + 0.5, w: 3.0, h: 0.66, fontSize: 14 });
  });
  s.addNotes(
    "[0:35] Il sistema è in esercizio. Le immagini Docker sono costruite una volta nella CI e girano identiche ovunque. La CI pubblica le immagini su GitHub Container Registry; la macchina virtuale su Azure le scarica da sola ogni cinque minuti, quindi la CI non ha credenziali della produzione, e tornare indietro significa cambiare un tag. " +
      "Caddy gestisce HTTPS, ogni notte un backup va su Blob Storage. Con un giga di RAM, il test di carico ci ha detto se bastava: lo vediamo ora.",
  );
}

// ---------- 12. Validation ----------
pres.addSection({ title: "Validazione e conclusioni" });
{
  const s = content("Validazione e conclusioni", "Validazione a più livelli");
  stat(s, 0.6, 1.4, 3.8, "208", "test automatici in 23 file; il nucleo si prova senza browser né GPS");
  stat(s, 4.75, 1.4, 3.8, "21 ms", "sync p95 con una classe di 30 telefoni su un solo Wi-Fi, 0 rifiuti");
  stat(s, 8.9, 1.4, 3.8, "400", "giocatori simulati sul budget della VM: 0 errori, CPU all'88 %");

  card(s, 0.6, 3.6, 5.9, 2.65, SOFT, "review");
  text(s, "Revisione indipendente prima della consegna", { x: 0.85, y: 3.75, w: 5.4, h: 0.5, fontSize: 18, bold: true, color: INK, fontFace: "Cambria" });
  text(
    s,
    "Il lock per giocatore stava su una connessione del pool, letture e scritture su altre: con dieci sync contemporanee l'API si sarebbe bloccata. Sfuggito ai test unitari e al test di carico; corretto con una transazione sulla connessione del lock e un test con un pool di una connessione.",
    { x: 0.85, y: 4.3, w: 5.4, h: 2.25, fontSize: 16 },
  );

  card(s, 6.8, 3.6, 5.9, 2.65, TINT, "beta");
  text(s, "Beta pubblica · 23 novembre – 30 dicembre", { x: 7.05, y: 3.75, w: 5.4, h: 0.5, fontSize: 18, bold: true, color: ACC, fontFace: "Cambria" });
  if (BETA && Array.isArray(BETA.stats) && BETA.stats.length) {
    BETA.stats.slice(0, 3).forEach((st, i) => {
      const x = 7.05 + i * 1.82;
      text(s, String(st.value), { x, y: 4.3, w: 1.7, h: 0.6, fontSize: 32, bold: true, color: ACC, fontFace: "Cambria", valign: "bottom" });
      text(s, String(st.label), { x, y: 4.95, w: 1.7, h: 0.75, fontSize: 13, color: TEXT });
    });
    if (BETA.note) text(s, String(BETA.note), { x: 7.05, y: 5.8, w: 5.4, h: 0.38, fontSize: 12, italic: true, color: MUTED });
  } else {
    text(
      s,
      "Giocatori che non conosciamo, telefoni e reti reali, la città vera: la qualità in uso (ISO/IEC 25019). Misure solo aggregate: quota di azioni arrivate offline, timbri per luogo, ritorni, SUS. I numeri sono raccolti alla chiusura, il 30 dicembre.",
      { x: 7.05, y: 4.3, w: 5.4, h: 2.25, fontSize: 16 },
    );
  }
  s.addNotes(
    "[0:50] La validazione va dal test unitario alla città. 208 test automatici, molti con iniezione di guasti: un server finto che perde le risposte, due risposte simultanee. Il test di carico sul budget della VM ci ha fatto cambiare due decisioni, il limite di richieste per indirizzo e la cache della classifica: è il passo «valutare» del processo di qualità. " +
      "La storia più istruttiva: una revisione indipendente prima della consegna ha trovato uno stallo del pool di connessioni, introdotto proprio da una correzione di concorrenza. Nessun test lo vedeva, perché nessun test generava abbastanza concorrenza. " +
      (BETA
        ? BETA.notes || "Infine la beta: commentare i numeri a schermo."
        : "Infine la beta pubblica, la qualità in uso: chiude il 30 dicembre e i suoi numeri aggregati entrano nella relazione."),
  );
}

// ---------- 13. Lessons and future work ----------
{
  const s = content("Validazione e conclusioni", "Lezioni apprese e sviluppi futuri");
  const lessons = [
    ["Il confine ha retto, quasi", "42 emendamenti senza cambiare forma al nucleo; due regole finite nell'hook useGame sono l'erosione da chiudere."],
    ["L'erosione nasce senza contesto", "Una PR scritta da un'AI senza le regole del repo ha triplicato una regola: le regole che contano diventano controlli automatici."],
    ["La concorrenza va provata", "I difetti di concorrenza sfuggono ai test che non la generano: la revisione dei lock è un passo di validazione."],
  ];
  text(s, "Lezioni", { x: 0.6, y: 1.45, w: 6.0, h: 0.5, fontSize: 22, bold: true, color: INK, fontFace: "Cambria" });
  lessons.forEach(([t, d], i) => {
    const y = 2.1 + i * 1.55;
    badge(s, 0.6, y + 0.03, 0.45, i + 1, ACC, 14);
    text(s, t, { x: 1.25, y, w: 5.4, h: 0.4, fontSize: 17, bold: true, color: INK });
    text(s, d, { x: 1.25, y: y + 0.42, w: 5.4, h: 1.0, fontSize: 15 });
  });
  card(s, 7.2, 1.45, 5.5, 5.3, SOFT, "future work");
  text(s, "Sviluppi futuri", { x: 7.5, y: 1.65, w: 5.0, h: 0.5, fontSize: 22, bold: true, color: INK, fontFace: "Cambria" });
  const future = [
    "Squadre e missioni, come operazioni Strong",
    "Guscio nativo con geofencing di sistema: la prova sperimentale di QS5",
    "Versioni delle regole e attraversamenti tra due fix",
    "Editor dei contenuti, per portare il gioco in altre città",
    "Content Security Policy, monitoraggio, prova del ripristino",
    "Safety: un avviso a guardare la strada mentre si gioca",
  ];
  text(
    s,
    future.map((f, i) => ({ text: f, options: { bullet: true, breakLine: i < future.length - 1 } })),
    { x: 7.5, y: 2.3, w: 5.0, h: 4.25, fontSize: 16, paraSpaceAfter: 10 },
  );
  s.addNotes(
    "[0:35] Tre lezioni. Il confine esagonale ha retto a 42 emendamenti: la demo con percorso simulato è sparita, sono arrivati gli account, la classifica è cambiata, e il nucleo non ha mai dovuto cambiare forma. Non è perfetto: la regola del timbro e la scelta del luogo vicino sono finite nell'hook dell'interfaccia, ed è il primo debito da chiudere, con una fitness function nella direzione opposta. " +
      "Una pull request scritta con un'AI che non conosceva il repository ha messo la stessa regola in tre posti con tre risultati diversi: la cura è stata strutturale, regole come controlli automatici, fitness function. E la concorrenza va provata con la concorrenza. " +
      "Il passo successivo più naturale è un guscio nativo, che sarebbe la verifica sperimentale dell'adattabilità; poi squadre e missioni, già classificate.",
  );
}

// ---------- 14. Closing ----------
{
  const s = pres.addSlide({ masterName: "CLOSING", sectionTitle: "Validazione e conclusioni" });
  s.addText("Grazie", { placeholder: "title" });
  text(s, "Domande?", { x: 0.7, y: 2.85, w: 6.0, h: 0.6, fontSize: 26, italic: true, color: ACC_LIGHT });
  text(
    s,
    [
      { text: "Gioca", options: { bold: true, color: ACC_LIGHT, breakLine: true } },
      { text: "game.artdexapp.tech", options: { breakLine: true } },
      { text: " ", options: { fontSize: 8, breakLine: true } },
      { text: "Codice, ADR e relazione", options: { bold: true, color: ACC_LIGHT, breakLine: true } },
      { text: "github.com/GRSDom/SAPD-Project" },
    ],
    { x: 0.7, y: 4.2, w: 6.5, h: 2.0, fontSize: 20, color: WHITE },
  );
  logoTile(s, 0.7, 0.3);
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 8.9, y: 1.5, w: 3.6, h: 3.6, rectRadius: 0.12, fill: { color: WHITE }, line: { type: "none" }, objectName: "qr card" });
  s.addImage({ path: IMG("qr.png"), x: 9.2, y: 1.8, w: 3.0, h: 3.0, altText: "QR code per game.artdexapp.tech" });
  text(s, "Inquadra per giocare a Lucera", { x: 8.9, y: 5.3, w: 3.6, h: 0.4, fontSize: 15, color: "D9DDF0", align: "center" });
  s.addNotes("[0:10] Grazie. Il gioco è aperto su game.artdexapp.tech; codice, ADR e relazione sono nel repository. Siamo pronti per le domande.");
}

(async () => {
  await pres.writeFile({ fileName: OUT });
  // Optional: write the palette into the theme, so new shapes added in PowerPoint match the deck.
  if (process.env.APPLY_THEME_JS) {
    const { applyTheme } = require(process.env.APPLY_THEME_JS);
    await applyTheme(OUT, {
      name: "ArtDex",
      headFontFace: "Cambria",
      bodyFontFace: "Calibri",
      colors: { dk1: TEXT, lt1: WHITE, dk2: INK, lt2: SOFT, accent1: INK, accent2: ACC, accent3: "4E6CB8", accent4: "D98B63", accent5: MUTED, accent6: "2E7D5B", hlink: INK, folHlink: ACC },
    });
  }
  console.log(`${path.relative(process.cwd(), OUT)} (gruppo ${GROUP}${BETA ? ", con i numeri della beta" : ""})`);
})();
