import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { isInsideGeofence, type Geofence, type Position } from "@sapd/game-core";
import { simulatedLocation } from "./adapters/simulatedLocation";

// Placeholder wiring: real POIs will come from the API and the game-core use cases.
const cathedral: Geofence = { center: { lat: 41.1288, lon: 16.8714 }, radiusMeters: 50 };
const demoRoute: Position[] = [
  { lat: 41.1288, lon: 16.8644 },
  { lat: 41.1288, lon: 16.8690 },
  { lat: 41.1288, lon: 16.8714 },
];

function App() {
  const [inside, setInside] = useState(false);
  useEffect(() => {
    const stop = simulatedLocation(demoRoute, 1500).watch((p) =>
      setInside(isInsideGeofence(p, cathedral)),
    );
    return stop;
  }, []);
  return <h1>{inside ? "Point of interest reached!" : "Walking…"}</h1>;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
