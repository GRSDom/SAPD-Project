import type { PhotoCredit } from "@sapd/game-core";

/** Photo of a place, or a drawn monument when no licensed photo is available yet. */
export function PoiPhoto({ photo, className }: { readonly photo: PhotoCredit | undefined; readonly className?: string }) {
  if (photo) {
    return <img className={`photo ${className ?? ""}`} src={`${import.meta.env.BASE_URL}${photo.file}`} alt={photo.alt} loading="lazy" />;
  }
  return (
    <div className={`photo photo--glyph ${className ?? ""}`} role="img" aria-label="Foto non ancora disponibile">
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path
          d="M8 54h48M12 54V30l20-14 20 14v24M22 54V38a10 10 0 0 1 20 0v16M12 30h40"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

/** Credit line required by the photo's licence. */
export function PhotoCaption({ photo }: { readonly photo: PhotoCredit | undefined }) {
  if (!photo) return null;
  return (
    <p className="caption">
      Foto: {photo.author} ·{" "}
      {photo.licenceUrl ? (
        <a href={photo.licenceUrl} target="_blank" rel="noreferrer">
          {photo.licence}
        </a>
      ) : (
        photo.licence
      )}{" "}
      ·{" "}
      <a href={photo.sourceUrl} target="_blank" rel="noreferrer">
        Wikimedia Commons
      </a>
    </p>
  );
}
