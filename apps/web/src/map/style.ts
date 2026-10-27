import { layers, namedFlavor } from "@protomaps/basemaps";
import type { StyleSpecification } from "maplibre-gl";
import { LUCERA_TILES_KEY } from "./offlineTiles";

// Soft, game-like palette for the passport-of-stamps direction (docs/design/core-loop-brief.md).
const flavor = {
  ...namedFlavor("light"),
  background: "#dfe9d3",
  earth: "#e3ecd8",
  water: "#bcd7ee",
  buildings: "#d3dce6",
  park_a: "#c4dcb3",
  park_b: "#bcd7a6",
  wood_a: "#b9d3a4",
  wood_b: "#b9d3a4",
  major: "#ffffff",
  minor_a: "#ffffff",
  minor_b: "#ffffff",
  minor_service: "#f7f7f2",
  other: "#f7f7f2",
  highway: "#ffffff",
};

/**
 * Offline map style: no text and no icons, so it needs neither glyph nor sprite files, only
 * the tile archive. Buildings are extruded to give the tilted view its depth.
 */
export function luceraStyle(): StyleSpecification {
  const flat = layers("protomaps", flavor).filter((l) => l.type !== "symbol" && l.id !== "buildings");
  return {
    version: 8,
    sources: {
      protomaps: {
        type: "vector",
        url: `pmtiles://${LUCERA_TILES_KEY}`,
      },
    },
    layers: [
      ...flat,
      {
        id: "buildings-3d",
        type: "fill-extrusion",
        source: "protomaps",
        "source-layer": "buildings",
        minzoom: 14,
        paint: {
          "fill-extrusion-color": flavor.buildings,
          "fill-extrusion-height": ["coalesce", ["get", "height"], 9],
          "fill-extrusion-base": ["coalesce", ["get", "min_height"], 0],
          "fill-extrusion-opacity": 0.95,
        },
      },
    ],
  };
}
