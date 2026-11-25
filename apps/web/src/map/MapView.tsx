import { useCallback, useEffect, useRef, useState } from "react";
import { Map as MapLibreMap, Marker } from "maplibre-gl";
import type { Poi, Position } from "@sapd/game-core";
import { circlePolygon } from "./circle";
import { registerLuceraTiles } from "./offlineTiles";
import { luceraStyle } from "./style";

interface Props {
  readonly pois: readonly Poi[];
  readonly position: Position | undefined;
  readonly accuracyMeters?: number;
  readonly heading: number;
  readonly activeId: string | undefined;
  readonly stamped: ReadonlySet<string>;
  readonly flat: boolean;
  readonly northUp: boolean;
  /** Whether the compass is on; off, the first tap on the compass button asks for it. */
  readonly compassOn: boolean;
  readonly onToggleNorthUp: () => void;
  readonly onSelectPoi: (poiId: string) => void;
}

const TILT_DEGREES = 62;
const FOLLOW_ZOOM = 17.4;
const FLAT_ZOOM = 16.6;

/** On wide screens the interface is a column on the left (styles/wide.css, same width and breakpoint). */
const WIDE_QUERY = "(min-width: 768px)";
const SIDE_PANEL_PX = 440;

/**
 * Where the followed player sits: lower on screen when tilted, so more of what lies ahead is visible,
 * and on wide screens in the middle of the map that the side column leaves visible.
 */
function followPadding(flat: boolean) {
  const left = typeof window.matchMedia === "function" && window.matchMedia(WIDE_QUERY).matches ? SIDE_PANEL_PX : 0;
  return { top: flat ? 0 : 300, bottom: 0, left, right: 0 };
}

const MIN_ZOOM = 13.8;
const MAX_ZOOM = 19.5;

export const LUCERA_BOUNDS: [[number, number], [number, number]] = [
  [15.31, 41.495],
  [15.355, 41.52],
];

function poiElement(id: string, name: string, onSelect: () => void): HTMLDivElement {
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

  const innerContent = `
    <img 
      class="poi__photo" 
      src="${import.meta.env.BASE_URL}photos/${id}.webp" 
      alt="${name}" 
      onerror="this.outerHTML='<div class=\\'poi__glyph\\'>🏛️</div>'" 
    />
  `;

  // The ✓ in .poi__seal shows once the place is stamped (.poi--stamped, styles/markers.css).
  el.innerHTML = `<span class="poi__disc">${innerContent}</span><span class="poi__seal">✓</span>`;
  return el;
}

/** Marks the stamped places and the active one on their markers. */
function styleMarkers(markers: ReadonlyMap<string, HTMLDivElement>, stamped: ReadonlySet<string>, activeId: string | undefined): void {
  for (const [id, el] of markers) {
    el.classList.toggle("poi--stamped", stamped.has(id));
    el.classList.toggle("poi--active", id === activeId);
  }
}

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

export function MapView({ pois, position, accuracyMeters, heading, activeId, stamped, flat, northUp, compassOn, onToggleNorthUp, onSelectPoi }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const needle = useRef<SVGGElement>(null);
  const map = useRef<MapLibreMap | undefined>(undefined);
  const markers = useRef(new Map<string, HTMLDivElement>());
  const puck = useRef<{ marker: Marker; beam: SVGElement } | undefined>(undefined);
  const lastPosition = useRef(position);
  lastPosition.current = position;
  const ready = useRef(false);
  const afterLoad = useRef<(() => void)[]>([]);
  // Runs `apply` on the map now if it is loaded, otherwise when it is. The map only exists after the
  // tiles (1.3 MB) arrive, so a change made before then must wait for it, not be dropped.
  const whenLoaded = useCallback((apply: (m: MapLibreMap) => void) => {
    const run = () => map.current && apply(map.current);
    if (ready.current) run();
    else afterLoad.current.push(run);
  }, []);
  // The last values, for the markers created when the map arrives (they may come after the facts).
  const markerState = useRef({ stamped, activeId });
  markerState.current = { stamped, activeId };
  const onSelect = useRef(onSelectPoi);
  onSelect.current = onSelectPoi;
  const [following, setFollowing] = useState(true);

  useEffect(() => {
    let cancelled = false;
    void registerLuceraTiles().then(() => {
      if (cancelled || !container.current) return;
      const m = new MapLibreMap({
        container: container.current,
        style: luceraStyle(),
        center: position ? [position.lon, position.lat] : [15.3336, 41.5081],
        zoom: FOLLOW_ZOOM,
        pitch: TILT_DEGREES,
        maxPitch: 70,
        maxBounds: LUCERA_BOUNDS,
        minZoom: MIN_ZOOM,
        maxZoom: MAX_ZOOM,
        attributionControl: false,
        keyboard: false,
      });
      map.current = m;
      if (import.meta.env.DEV) (window as unknown as { __sapdMap?: MapLibreMap }).__sapdMap = m;
      m.on("error", (e) => console.error("map error:", e.error?.message ?? e));

      m.on("movestart", (e) => {
        if (e.originalEvent) setFollowing(false);
      });
      m.on("dragstart", () => setFollowing(false));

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
        m.addLayer({
          id: "geofence-fill",
          type: "fill",
          source: "geofences",
          filter: ["==", ["get", "id"], ""],
          paint: { "fill-color": "#2b3a8c", "fill-opacity": 0.16 },
        });
        m.addLayer({
          id: "geofence-line",
          type: "line",
          source: "geofences",
          paint: { "line-color": "#2b3a8c", "line-width": 2, "line-dasharray": [3, 2], "line-opacity": 0.55 },
        });
        m.addSource("accuracy", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
        m.addLayer({ id: "accuracy-fill", type: "fill", source: "accuracy", paint: { "fill-color": "#3b5bdb", "fill-opacity": 0.12 } });
        m.addLayer({ id: "accuracy-line", type: "line", source: "accuracy", paint: { "line-color": "#3b5bdb", "line-width": 1, "line-opacity": 0.5 } });
        ready.current = true;
        for (const run of afterLoad.current.splice(0)) run();
      });

      for (const p of pois) {
        const el = poiElement(p.id, p.name, () => onSelect.current(p.id));
        markers.current.set(p.id, el);
        new Marker({ element: el, anchor: "bottom" }).setLngLat([p.geofence.center.lon, p.geofence.center.lat]).addTo(m);
      }
      // Stamps loaded before the map are shown too, without waiting for the next position.
      styleMarkers(markers.current, markerState.current.stamped, markerState.current.activeId);

      // The puck shows only a real position: before the first fix it is hidden, not parked somewhere in the town.
      const el = puckElement();
      const known = lastPosition.current;
      el.style.visibility = known ? "visible" : "hidden";
      const marker = new Marker({ element: el, anchor: "center", pitchAlignment: "viewport", rotationAlignment: "viewport" })
        .setLngLat(known ? [known.lon, known.lat] : [15.3336, 41.5081])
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
  }, []);

  useEffect(() => {
    styleMarkers(markers.current, stamped, activeId);
  }, [stamped, activeId]);

  useEffect(() => {
    whenLoaded((m) => m.setFilter("geofence-fill", ["==", ["get", "id"], activeId ?? ""]));
  }, [activeId, whenLoaded]);

  useEffect(() => {
    whenLoaded((m) => {
      const source = m.getSource("accuracy") as { setData: (d: unknown) => void } | undefined;
      source?.setData({
        type: "FeatureCollection",
        features:
          position && accuracyMeters !== undefined ? [{ type: "Feature", properties: {}, geometry: circlePolygon(position, Math.max(accuracyMeters, 1)) }] : [],
      });
    });
  }, [position, accuracyMeters, whenLoaded]);

  useEffect(() => {
    const m = map.current;
    if (puck.current) puck.current.marker.getElement().style.visibility = position ? "visible" : "hidden";
    if (!m || !position) return;
    const bearing = northUp ? 0 : heading;
    puck.current?.marker.setLngLat([position.lon, position.lat]);
    if (puck.current) puck.current.beam.style.transform = `rotate(${heading - bearing}deg)`;
    if (following) {
      m.easeTo({
        center: [position.lon, position.lat],
        bearing,
        pitch: flat ? 0 : TILT_DEGREES,
        zoom: flat ? FLAT_ZOOM : FOLLOW_ZOOM,
        padding: followPadding(flat),
        duration: 480,
        easing: (t: number) => t,
      });
    }
  }, [position, heading, flat, northUp, following]);

  useEffect(() => {
    const m = map.current;
    if (!m || following) return;
    m.easeTo({ bearing: northUp ? 0 : heading, duration: 300 });
  }, [northUp, following, heading]);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    m.easeTo({
      pitch: flat ? 0 : TILT_DEGREES,
      zoom: flat ? FLAT_ZOOM : FOLLOW_ZOOM,
      padding: followPadding(flat),
      duration: 350,
    });
  }, [flat]);

  const handleRecenter = () => {
    setFollowing(true);
    const m = map.current;
    if (!m) return;
    const target = position ? [position.lon, position.lat] : [15.3336, 41.5081];
    const bearing = northUp ? 0 : heading;
    m.easeTo({
      center: target as [number, number],
      bearing,
      pitch: flat ? 0 : TILT_DEGREES,
      zoom: flat ? FLAT_ZOOM : FOLLOW_ZOOM,
      padding: followPadding(flat),
      duration: 500,
    });
  };

  return (
    <>
      <div ref={container} className="map" />
      <button
        className={`compass ${compassOn ? "" : "compass--off"}`}
        type="button"
        aria-pressed={northUp}
        aria-label={
          !compassOn
            ? "Bussola disattivata: tocca per attivarla e orientare la mappa nella tua direzione"
            : northUp
              ? "Bussola: mappa orientata a nord. Tocca per orientarla nella tua direzione"
              : "Bussola: tocca per orientare la mappa a nord"
        }
        title={!compassOn ? "Attiva la bussola" : undefined}
        onClick={onToggleNorthUp}
      >
        <svg viewBox="0 0 36 36" aria-hidden="true">
          <circle cx="18" cy="18" r="14.5" fill="none" stroke="#e2e8f0" strokeWidth="1" />
          <g ref={needle} className="compass__needle">
            <polygon points="18,6.5 18,18 15,18" fill="#ff3b30" />
            <polygon points="18,6.5 21,18 18,18" fill="#dc2626" />
            <polygon points="18,29.5 18,18 15,18" fill="#cbd5e1" />
            <polygon points="18,29.5 21,18 18,18" fill="#cbd5e1" />
            <circle cx="18" cy="18" r="2.4" fill="#2b3a8c" stroke="#fff" strokeWidth="1" />
            <text x="18" y="5.2" fontSize="6.5" fontWeight="900" fill="#ff3b30" textAnchor="middle" fontFamily="system-ui,sans-serif">
              N
            </text>
          </g>
        </svg>
      </button>

      <button
        className="recenter"
        type="button"
        aria-pressed={following}
        aria-label={following ? "Mappa centrata sulla tua posizione: tocca per ricentrare" : "Centra la mappa sulla tua posizione"}
        title={following ? "Mappa centrata sulla tua posizione" : "Centra sulla tua posizione"}
        onClick={handleRecenter}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="7" />
          <circle cx="12" cy="12" r="2.5" fill={following ? "currentColor" : "none"} />
          <line x1="12" y1="1" x2="12" y2="4" />
          <line x1="12" y1="20" x2="12" y2="23" />
          <line x1="1" y1="12" x2="4" y2="12" />
          <line x1="20" y1="12" x2="23" y2="12" />
        </svg>
      </button>
    </>
  );
}
