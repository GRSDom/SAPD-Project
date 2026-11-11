import { describe, expect, it } from "vitest";
import { luceraPois } from "../content/lucera.js";
import { placeHere } from "./placeHere.js";

const cathedral = luceraPois.find((p) => p.id === "cattedrale")!;
const museum = luceraPois.find((p) => p.id === "museo-diocesano")!;
const atCathedral = cathedral.geofence.center;

describe("placeHere", () => {
  it("offers the nearest place when the circles overlap, whatever the order they were entered in", () => {
    expect(placeHere([museum, cathedral], atCathedral, new Set())).toBe(cathedral);
    expect(placeHere([cathedral, museum], atCathedral, new Set())).toBe(cathedral);
    expect(placeHere([cathedral, museum], museum.geofence.center, new Set())).toBe(museum);
  });

  it("offers a place not stamped yet before a nearer stamped one", () => {
    expect(placeHere([cathedral, museum], atCathedral, new Set([cathedral.id]))).toBe(museum);
  });

  it("offers the nearest when every place is stamped, and nothing when the player is in no circle", () => {
    expect(placeHere([museum, cathedral], atCathedral, new Set([cathedral.id, museum.id]))).toBe(cathedral);
    expect(placeHere([], atCathedral, new Set())).toBeUndefined();
  });

  it("keeps the given order without a position", () => {
    expect(placeHere([museum, cathedral], undefined, new Set())).toBe(museum);
  });
});
