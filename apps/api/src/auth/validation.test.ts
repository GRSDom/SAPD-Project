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
    expect(() => normalizeNickname("Ada‮ecalovol")).toThrow(/non consentiti/); // right-to-left override
    expect(() => normalizeNickname("Ad​a")).toThrow(/non consentiti/); // zero-width space
    expect(() => normalizeNickname("--")).toThrow(/lettera o un numero/);
    expect(() => normalizeNickname(42)).toThrow(/obbligatorio/);
  });
});

describe("requireString and validatePassword", () => {
  it("bound every field", () => {
    expect(() => requireString("x".repeat(LIMITS.text + 1), "nome")).toThrow(/supera il limite/);
    expect(requireString("  ok  ", "campo")).toBe("ok");
    expect(() => validatePassword("a1".repeat(65))).toThrow(/al massimo/);
    expect(() => validatePassword("abcdefgh")).toThrow(/lettera e un numero/);
  });
});

describe("isOffensive (public ranking, open beta)", () => {
  it("catches insults however they are spelt", () => {
    for (const name of ["Cazzone", "C4zz0", "va ff an culo", "Fuuuuck", "Porco Dio", "stronzo99", "Merdà", "S!eg Heil"])
      expect(isOffensive(name), name).toBe(true);
    expect(() => normalizeNickname("Il Cazzaro")).toThrow(/non consentito/);
  });

  it("catches the team's additions: dialect, family insults, as words or roots", () => {
    const blocked = [
      "Trimone",
      "Mammt",
      "TuaMamma",
      "tua mamma",
      "Mammeta",
      "pat't",
      "Sor't",
      "Frat't",
      "Il Culo",
      "PeneGrande",
      "Morti Tuoi",
      "Mocc",
      "Spermino",
      "Ktm",
      "Negro",
      "Bocchino",
      "Gay",
      "Lesbica",
      "Finocchio",
      "Padre",
    ];
    for (const name of blocked) expect(isOffensive(name), name).toBe(true);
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
      "Kikka",
      "Duccio",
      "Federico II",
      // Words that hold an ambiguous word inside them, not as a word of their own
      "Patrizia",
      "Patrick",
      "Spatola",
      "Penelope",
      "Immortale",
      "Mortara",
      "Moccia",
      "Moka",
      "Finocchiaro",
      "Sortino",
      "Fratini",
      "Culotta",
      "Gaia",
      "Gaya",
    ];
    for (const name of [...ordinary, ...luceraPois.map((p) => p.name)]) expect(isOffensive(name), name).toBe(false);
  });
});
