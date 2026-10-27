import { addProtocol, setWorkerUrl } from "maplibre-gl";
// MapLibre 6 runs tile parsing in a module worker; bundle it so it is served and precached with the app.
import mapWorkerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import { PMTiles, Protocol, type RangeResponse, type Source } from "pmtiles";

/** Key used in the style as `pmtiles://lucera`. */
export const LUCERA_TILES_KEY = "lucera";

/**
 * Serves tile bytes from memory. The whole Lucera extract is about 1.3 MB, so the app loads
 * it once (from the service worker cache when offline) instead of relying on HTTP range
 * requests, which a precaching service worker does not answer by default.
 */
class MemorySource implements Source {
  private readonly key: string;
  private readonly buffer: ArrayBuffer;

  constructor(key: string, buffer: ArrayBuffer) {
    this.key = key;
    this.buffer = buffer;
  }

  getKey(): string {
    return this.key;
  }

  getBytes(offset: number, length: number): Promise<RangeResponse> {
    return Promise.resolve({ data: this.buffer.slice(offset, offset + length) });
  }
}

let registered: Promise<void> | undefined;

/** Loads the Lucera tiles and registers the `pmtiles://` protocol with MapLibre (once). */
export function registerLuceraTiles(url = `${import.meta.env.BASE_URL}maps/lucera.pmtiles`): Promise<void> {
  registered ??= (async () => {
    setWorkerUrl(mapWorkerUrl);
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Cannot load the map tiles (${response.status})`);
    const protocol = new Protocol();
    protocol.add(new PMTiles(new MemorySource(LUCERA_TILES_KEY, await response.arrayBuffer())));
    addProtocol("pmtiles", protocol.tile);
  })();
  return registered;
}
