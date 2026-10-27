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
  readonly heading: number;
  readonly activeId: string | undefined;
  readonly stamped: ReadonlySet<string>;
  /** Flat north-up view instead of the tilted follow camera. */
  readonly topDown: boolean;
}

const TILT_DEGREES = 62;
const FOLLOW_ZOOM = 17.4;

function poiElement(name: string): HTMLDivElement {
  const el = document.createElement("div");
  el.className = "poi";
  el.setAttribute("role", "img");
  el.setAttribute("aria-label", name);
  el.innerHTML = '<span class="poi__disc"></span><span class="poi__seal"></span>';
  return el;
}

/** The map is presentation only: it draws the state it is given and owns no game rule. */
export function MapView({ pois, position, heading, activeId, stamped, topDown }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibreMap | undefined>(undefined);
  const markers = useRef(new Map<string, HTMLDivElement>());
  const avatar = useRef<Marker | undefined>(undefined);
  const ready = useRef(false);
  const afterLoad = useRef<(() => void)[]>([]);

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
        ready.current = true;
        for (const run of afterLoad.current.splice(0)) run();
      });
      for (const p of pois) {
        const el = poiElement(p.name);
        markers.current.set(p.id, el);
        new Marker({ element: el, anchor: "bottom" }).setLngLat([p.geofence.center.lon, p.geofence.center.lat]).addTo(m);
      }
      const you = document.createElement("div");
      you.className = "avatar";
      you.setAttribute("role", "img");
      you.setAttribute("aria-label", "La tua posizione");
      you.innerHTML = '<span class="avatar__head"></span><span class="avatar__body"></span>';
      avatar.current = new Marker({ element: you, anchor: "bottom", pitchAlignment: "viewport", rotationAlignment: "viewport" })
        .setLngLat([15.3336, 41.5081])
        .addTo(m);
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

  useEffect(() => {
    const m = map.current;
    if (!m || !position) return;
    avatar.current?.setLngLat([position.lon, position.lat]);
    m.easeTo({
      center: [position.lon, position.lat],
      bearing: topDown ? 0 : heading,
      pitch: topDown ? 0 : TILT_DEGREES,
      zoom: topDown ? 16.6 : FOLLOW_ZOOM,
      padding: topDown ? { top: 0, bottom: 0, left: 0, right: 0 } : { top: 300, bottom: 0, left: 0, right: 0 },
      duration: 480,
      easing: (t: number) => t,
    });
  }, [position, heading, topDown]);

  return <div ref={container} className="map" />;
}
