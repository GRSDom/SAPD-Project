import { useEffect, useRef } from "react";
import { Map as MapLibreMap, Marker } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { Poi, Position } from "@sapd/game-core";
import { circlePolygon } from "./circle";
import { registerLuceraTiles } from "./offlineTiles";
import { luceraStyle } from "./style";

interface Props {
  readonly pois: readonly Poi[];
  readonly position: Position | undefined;
  /** Estimated error of the position in metres; drawn on the ground around the puck. */
  readonly accuracyMeters?: number;
  /** Direction of travel in degrees clockwise from north. */
  readonly heading: number;
  readonly activeId: string | undefined;
  readonly stamped: ReadonlySet<string>;
  /** Flat view (no tilt) instead of the tilted camera. */
  readonly flat: boolean;
  /** Keep north at the top instead of rotating the map with the direction of travel. */
  readonly northUp: boolean;
  readonly onToggleNorthUp: () => void;
  /** Called when the player taps a place's marker. */
  readonly onSelectPoi: (poiId: string) => void;
}

const TILT_DEGREES = 62;
const FOLLOW_ZOOM = 17.4;
const FLAT_ZOOM = 16.6;

function poiElement(name: string, onSelect: () => void): HTMLDivElement {
  const el = document.createElement("div");
  el.className = "poi";
  el.setAttribute("role", "button");
  el.tabIndex = 0;
  el.setAttribute("aria-label", `${name}: apri la scheda`);
  el.addEventListener("click", onSelect);
  el.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelect();
    }
  });
  el.innerHTML = '<span class="poi__disc"></span><span class="poi__seal"></span>';
  return el;
}

/** Location puck in the style of the system maps: blue dot, heading beam, pulsing halo. */
function puckElement(): HTMLDivElement {
  const el = document.createElement("div");
  el.className = "puck";
  el.setAttribute("role", "img");
  el.setAttribute("aria-label", "La tua posizione");
  el.innerHTML =
    '<svg class="puck__beam" viewBox="0 0 160 160" aria-hidden="true">' +
    '<defs><radialGradient id="puck-beam" cx="80" cy="80" r="75" gradientUnits="userSpaceOnUse">' +
    '<stop offset="0" style="stop-color:var(--puck)" stop-opacity=".55"/><stop offset=".35" style="stop-color:var(--puck)" stop-opacity=".25"/>' +
    '<stop offset=".7" style="stop-color:var(--puck)" stop-opacity=".08"/><stop offset="1" style="stop-color:var(--puck)" stop-opacity="0"/>' +
    '</radialGradient></defs><path d="M80,80 L52,10 A75,75 0 0,1 108,10 Z" fill="url(#puck-beam)"/></svg>' +
    '<span class="puck__pulse"></span><span class="puck__halo"></span><span class="puck__dot"></span>';
  return el;
}

/** The map is presentation only: it draws the state it is given and owns no game rule. */
export function MapView({ pois, position, accuracyMeters, heading, activeId, stamped, flat, northUp, onToggleNorthUp, onSelectPoi }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const needle = useRef<SVGGElement>(null);
  const map = useRef<MapLibreMap | undefined>(undefined);
  const markers = useRef(new Map<string, HTMLDivElement>());
  const puck = useRef<{ marker: Marker; beam: SVGElement } | undefined>(undefined);
  const ready = useRef(false);
  const afterLoad = useRef<(() => void)[]>([]);
  const onSelect = useRef(onSelectPoi);
  onSelect.current = onSelectPoi;

  useEffect(() => {
    let cancelled = false;
    void registerLuceraTiles().then(() => {
      if (cancelled || !container.current) return;
      const m = new MapLibreMap({
        container: container.current,
        style: luceraStyle(),
        center: [15.3336, 41.5081],
        zoom: FOLLOW_ZOOM,
        pitch: TILT_DEGREES,
        maxPitch: 70,
        interactive: false,
        attributionControl: false,
      });
      map.current = m;
      if (import.meta.env.DEV) (window as unknown as { __sapdMap?: MapLibreMap }).__sapdMap = m;
      m.on("error", (e) => console.error("map error:", e.error?.message ?? e));
      // The compass needle always points to north: it turns against the map's bearing.
      m.on("rotate", () => {
        if (needle.current) needle.current.style.transform = `rotate(${-m.getBearing()}deg)`;
      });
      m.on("load", () => {
        m.addSource("geofences", {
          type: "geojson",
          data: {
            type: "FeatureCollection",
            features: pois.map((p) => ({
              type: "Feature" as const,
              properties: { id: p.id },
              geometry: circlePolygon(p.geofence.center, p.geofence.radiusMeters),
            })),
          },
        });
        m.addLayer({ id: "geofence-fill", type: "fill", source: "geofences", filter: ["==", ["get", "id"], ""], paint: { "fill-color": "#2b3a8c", "fill-opacity": 0.16 } });
        m.addLayer({ id: "geofence-line", type: "line", source: "geofences", paint: { "line-color": "#2b3a8c", "line-width": 2, "line-dasharray": [3, 2], "line-opacity": 0.55 } });
        m.addSource("accuracy", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
        m.addLayer({ id: "accuracy-fill", type: "fill", source: "accuracy", paint: { "fill-color": "#3b5bdb", "fill-opacity": 0.12 } });
        m.addLayer({ id: "accuracy-line", type: "line", source: "accuracy", paint: { "line-color": "#3b5bdb", "line-width": 1, "line-opacity": 0.5 } });
        ready.current = true;
        for (const run of afterLoad.current.splice(0)) run();
      });
      for (const p of pois) {
        const el = poiElement(p.name, () => onSelect.current(p.id));
        markers.current.set(p.id, el);
        new Marker({ element: el, anchor: "bottom" }).setLngLat([p.geofence.center.lon, p.geofence.center.lat]).addTo(m);
      }
      const el = puckElement();
      const marker = new Marker({ element: el, anchor: "center", pitchAlignment: "viewport", rotationAlignment: "viewport" })
        .setLngLat([15.3336, 41.5081])
        .addTo(m);
      puck.current = { marker, beam: el.querySelector<SVGElement>(".puck__beam")! };
    });
    return () => {
      cancelled = true;
      ready.current = false;
      map.current?.remove();
      map.current = undefined;
      markers.current.clear();
    };
    // The map is created once; later props are applied by the effects below.
  }, []);

  useEffect(() => {
    for (const [id, el] of markers.current) {
      el.classList.toggle("poi--stamped", stamped.has(id));
      el.classList.toggle("poi--active", id === activeId);
    }
  }, [stamped, activeId, position]);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    const apply = () => m.setFilter("geofence-fill", ["==", ["get", "id"], activeId ?? ""]);
    if (ready.current) apply();
    else afterLoad.current.push(apply);
  }, [activeId]);

  // The ground circle of the GPS error (only when the device reports one).
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    const apply = () => {
      const source = m.getSource("accuracy") as { setData: (d: unknown) => void } | undefined;
      source?.setData({
        type: "FeatureCollection",
        features:
          position && accuracyMeters !== undefined
            ? [{ type: "Feature", properties: {}, geometry: circlePolygon(position, Math.max(accuracyMeters, 1)) }]
            : [],
      });
    };
    if (ready.current) apply();
    else afterLoad.current.push(apply);
  }, [position, accuracyMeters]);

  useEffect(() => {
    const m = map.current;
    if (!m || !position) return;
    const bearing = northUp ? 0 : heading;
    puck.current?.marker.setLngLat([position.lon, position.lat]);
    // The beam shows where the player is heading relative to the screen's up direction.
    if (puck.current) puck.current.beam.style.transform = `rotate(${heading - bearing}deg)`;
    m.easeTo({
      center: [position.lon, position.lat],
      bearing,
      pitch: flat ? 0 : TILT_DEGREES,
      zoom: flat ? FLAT_ZOOM : FOLLOW_ZOOM,
      padding: flat ? { top: 0, bottom: 0, left: 0, right: 0 } : { top: 300, bottom: 0, left: 0, right: 0 },
      duration: 480,
      easing: (t: number) => t,
    });
  }, [position, heading, flat, northUp]);

  return (
    <>
      <div ref={container} className="map" />
      <button
        className="compass"
        type="button"
        aria-pressed={northUp}
        aria-label={northUp ? "Bussola: la mappa è orientata a nord. Tocca per seguire la direzione di marcia" : "Bussola: tocca per orientare la mappa a nord"}
        onClick={onToggleNorthUp}
      >
        <svg viewBox="0 0 36 36" aria-hidden="true">
          <circle cx="18" cy="18" r="14.5" fill="none" stroke="#e2e8f0" strokeWidth="1" />
          <g ref={needle} className="compass__needle">
            <polygon points="18,6.5 18,18 15,18" fill="#ff3b30" />
            <polygon points="18,6.5 21,18 18,18" fill="#dc2626" />
            <polygon points="18,29.5 18,18 15,18" fill="#cbd5e1" />
            <polygon points="18,29.5 21,18 18,18" fill="#94a3b8" />
            <circle cx="18" cy="18" r="2.4" fill="#2b3a8c" stroke="#fff" strokeWidth="1" />
            <text x="18" y="5.2" fontSize="6.5" fontWeight="900" fill="#ff3b30" textAnchor="middle" fontFamily="system-ui,sans-serif">N</text>
          </g>
        </svg>
      </button>
    </>
  );
}
