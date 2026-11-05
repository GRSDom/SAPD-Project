import React from "react";

export interface AvatarDef {
  id: string;
  name: string;
  role: string;
  bg: string;
  accent: string;
}

export const AVATAR_LIST: readonly AvatarDef[] = [
  { id: "esploratore", name: "Esploratore", role: "Avventuriero", bg: "#fef3c7", accent: "#d97706" },
  { id: "cavaliere", name: "Cavaliere", role: "Difensore", bg: "#e2e8f0", accent: "#475569" },
  { id: "storico", name: "Storico", role: "Archivista", bg: "#ede9fe", accent: "#7c3aed" },
  { id: "archeologo", name: "Archeologo", role: "Ricercatore", bg: "#ffedd5", accent: "#ea580c" },
  { id: "imperatore", name: "Imperatore", role: "Federico II", bg: "#fef08a", accent: "#ca8a04" },
  { id: "viaggiatore", name: "Viaggiatore", role: "Pellegrino", bg: "#dbeafe", accent: "#2563eb" },
  { id: "cartografo", name: "Cartografo", role: "Geografo", bg: "#ccfbf1", accent: "#0d9488" },
  { id: "artista", name: "Artista", role: "Pittore", bg: "#fce7f3", accent: "#db2777" },
  { id: "studioso", name: "Studioso", role: "Accademico", bg: "#e0e7ff", accent: "#4338ca" },
  { id: "sentinella", name: "Sentinella", role: "Guardiano", bg: "#fee2e2", accent: "#dc2626" },
  { id: "svevo", name: "Nobile Svevo", role: "Cavaliere Svevo", bg: "#fef9c3", accent: "#a16207" },
  { id: "angioino", name: "Angioino", role: "Castellano", bg: "#dcfce7", accent: "#16a34a" },
  { id: "filosofo", name: "Filosofo", role: "Pensatore", bg: "#f3e8ff", accent: "#9333ea" },
  { id: "scrivano", name: "Scrivano", role: "Notaio", bg: "#fae8ff", accent: "#c026d3" },
  { id: "pellegrino", name: "Pellegrino", role: "Camminatore", bg: "#f1f5f9", accent: "#64748b" },
  { id: "navigatore", name: "Navigatore", role: "Esploratore", bg: "#e0f2fe", accent: "#0284c7" },
  { id: "botanico", name: "Botanico", role: "Naturalista", bg: "#d1fae5", accent: "#059669" },
  { id: "scienziato", name: "Scienziato", role: "Inventore", bg: "#f0fdf4", accent: "#15803d" },
  { id: "alchimista", name: "Alchimista", role: "Mago", bg: "#fae8ff", accent: "#a21caf" },
  { id: "custode", name: "Custode", role: "Guida Locale", bg: "#ffe4e6", accent: "#e11d48" },
];

interface AvatarProps {
  avatarId?: string;
  size?: number;
  className?: string;
  animated?: boolean;
}

export function AnimatedAvatar({ avatarId = "esploratore", size = 48, className = "", animated = true }: AvatarProps) {
  const def = AVATAR_LIST.find((a) => a.id === avatarId) ?? AVATAR_LIST[0]!;
  const animClass = animated ? "omino--animated" : "";

  // Render character head accessories and styles based on ID
  const renderAccessory = () => {
    switch (def.id) {
      case "esploratore":
        // Explorer Hat
        return (
          <g className="omino__acc">
            <ellipse cx="32" cy="20" rx="20" ry="4" fill="#b45309" />
            <path d="M20,20 C20,12 44,12 44,20 Z" fill="#d97706" />
            <rect x="20" y="18" width="24" height="2" fill="#78350f" />
          </g>
        );
      case "cavaliere":
        // Knight Helmet with plume
        return (
          <g className="omino__acc">
            <path d="M18,24 C18,12 46,12 46,24 L46,28 L18,28 Z" fill="#94a3b8" />
            <path d="M30,8 C28,14 36,14 34,8 Z" fill="#dc2626" className="omino__plume" />
            <rect x="22" y="22" width="20" height="3" rx="1.5" fill="#334155" />
          </g>
        );
      case "storico":
        // Glasses and hair
        return (
          <g className="omino__acc">
            <path d="M18,22 C18,14 46,14 46,22 C46,16 38,14 32,14 C26,14 18,16 18,22 Z" fill="#64748b" />
            <circle cx="26" cy="30" r="4.5" fill="none" stroke="#475569" strokeWidth="1.5" />
            <circle cx="38" cy="30" r="4.5" fill="none" stroke="#475569" strokeWidth="1.5" />
            <line x1="30.5" y1="30" x2="33.5" y2="30" stroke="#475569" strokeWidth="1.5" />
          </g>
        );
      case "archeologo":
        // Headlamp band
        return (
          <g className="omino__acc">
            <rect x="18" y="20" width="28" height="3" rx="1" fill="#78350f" />
            <circle cx="32" cy="20" r="3.5" fill="#facc15" stroke="#ca8a04" strokeWidth="1" className="omino__glow" />
          </g>
        );
      case "imperatore":
        // Golden Laurel wreath / crown
        return (
          <g className="omino__acc">
            <path d="M19,20 Q22,14 26,18 Q30,12 32,16 Q34,12 38,18 Q42,14 45,20 L44,23 L20,23 Z" fill="#eab308" />
            <circle cx="32" cy="14" r="2" fill="#ef4444" className="omino__gem" />
          </g>
        );
      case "viaggiatore":
        // Bandana and warm scarf
        return (
          <g className="omino__acc">
            <path d="M18,21 C20,15 44,15 46,21 Z" fill="#2563eb" />
            <path d="M20,41 Q32,44 44,41 Q32,47 20,41 Z" fill="#1d4ed8" />
          </g>
        );
      case "cartografo":
        // Beret with compass needle
        return (
          <g className="omino__acc">
            <ellipse cx="32" cy="18" rx="15" ry="6" fill="#0f766e" />
            <circle cx="32" cy="14" r="2" fill="#facc15" />
          </g>
        );
      case "artista":
        // Painter beret and french mustache
        return (
          <g className="omino__acc">
            <path d="M19,20 C19,13 45,13 45,20 C42,16 35,16 32,16 Z" fill="#be185d" />
            <circle cx="38" cy="13" r="2.5" fill="#db2777" />
            <path d="M26,36 Q29,34 32,36 Q35,34 38,36" fill="none" stroke="#581c87" strokeWidth="1.2" strokeLinecap="round" />
          </g>
        );
      case "studioso":
        // Graduation cap / Toga
        return (
          <g className="omino__acc">
            <polygon points="32,11 48,17 32,23 16,17" fill="#1e1b4b" />
            <rect x="23" y="19" width="18" height="4" fill="#312e81" />
            <line x1="43" y1="18" x2="45" y2="25" stroke="#f59e0b" strokeWidth="1.5" />
          </g>
        );
      case "sentinella":
        // Guard visor & armor collar
        return (
          <g className="omino__acc">
            <path d="M18,21 C18,13 46,13 46,21 L46,25 L18,25 Z" fill="#b91c1c" />
            <rect x="22" y="21" width="20" height="3" fill="#fef08a" />
          </g>
        );
      case "svevo":
        // Crown of Swabia
        return (
          <g className="omino__acc">
            <path d="M19,23 L22,15 L26,20 L32,13 L38,20 L42,15 L45,23 Z" fill="#f59e0b" stroke="#b45309" strokeWidth="1" />
            <circle cx="32" cy="13" r="1.5" fill="#3b82f6" />
          </g>
        );
      case "angioino":
        // Angevin cap with fleur-de-lis
        return (
          <g className="omino__acc">
            <path d="M19,23 C20,14 44,14 45,23 Z" fill="#15803d" />
            <circle cx="32" cy="17" r="2.5" fill="#facc15" />
          </g>
        );
      case "filosofo":
        // Wavy hair & wise beard
        return (
          <g className="omino__acc">
            <path d="M18,23 C16,14 48,14 46,23 Z" fill="#94a3b8" />
            <path d="M24,37 C24,45 40,45 40,37 Z" fill="#cbd5e1" />
          </g>
        );
      case "scrivano":
        // Quill behind ear
        return (
          <g className="omino__acc">
            <path d="M19,22 C21,15 43,15 45,22 Z" fill="#86198f" />
            <path d="M42,28 L50,15 L48,14 L41,26 Z" fill="#facc15" className="omino__quill" />
          </g>
        );
      case "pellegrino":
        // Wide brim felt hat with scallop
        return (
          <g className="omino__acc">
            <ellipse cx="32" cy="21" rx="19" ry="5" fill="#475569" />
            <path d="M22,21 C22,14 42,14 42,21 Z" fill="#334155" />
            <circle cx="32" cy="19" r="2.5" fill="#f8fafc" />
          </g>
        );
      case "navigatore":
        // Captain cap
        return (
          <g className="omino__acc">
            <rect x="20" y="15" width="24" height="7" rx="2" fill="#0369a1" />
            <ellipse cx="32" cy="22" rx="16" ry="3" fill="#0f172a" />
            <polygon points="32,16 34,20 30,20" fill="#facc15" />
          </g>
        );
      case "botanico":
        // Sprout / leaf headband
        return (
          <g className="omino__acc">
            <rect x="19" y="21" width="26" height="3" rx="1" fill="#047857" />
            <path d="M32,20 C30,12 37,13 32,20 C34,14 40,16 32,20" fill="#34d399" className="omino__sprout" />
          </g>
        );
      case "scienziato":
        // Magnifying visor / scientist goggles
        return (
          <g className="omino__acc">
            <rect x="18" y="20" width="28" height="3" fill="#166534" />
            <circle cx="27" cy="27" r="4.5" fill="#86efac" stroke="#15803d" strokeWidth="1.5" />
            <circle cx="37" cy="27" r="4.5" fill="#86efac" stroke="#15803d" strokeWidth="1.5" />
            <line x1="31.5" y1="27" x2="32.5" y2="27" stroke="#15803d" strokeWidth="1.5" />
          </g>
        );
      case "alchimista":
        // Mystic hood
        return (
          <g className="omino__acc">
            <path d="M16,30 C16,10 48,10 48,30 C48,22 42,16 32,16 C22,16 16,22 16,30 Z" fill="#581c87" />
            <polygon points="32,6 34,12 30,12" fill="#e879f9" className="omino__sparkle" />
          </g>
        );
      case "custode":
      default:
        // Key keeper badge / cap
        return (
          <g className="omino__acc">
            <ellipse cx="32" cy="20" rx="16" ry="4" fill="#be123c" />
            <path d="M22,20 C22,14 42,14 42,20 Z" fill="#e11d48" />
            <circle cx="32" cy="18" r="2" fill="#fef08a" />
          </g>
        );
    }
  };

  return (
    <div
      className={`omino ${animClass} ${className}`}
      style={{
        width: size,
        height: size,
        backgroundColor: def.bg,
        borderRadius: "50%",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
        boxShadow: "0 2px 5px rgba(0,0,0,0.12)",
        flexShrink: 0,
      }}
      title={`${def.name} (${def.role})`}
    >
      <svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true">
        {/* Shadow */}
        <ellipse cx="32" cy="60" rx="16" ry="3" fill="rgba(0,0,0,0.08)" />

        {/* Body / Shoulders */}
        <path d="M18,58 C18,46 46,46 46,58 Z" fill={def.accent} />
        <path d="M28,47 L36,47 L34,55 L30,55 Z" fill="#ffffff" opacity="0.6" />

        {/* Head */}
        <g className="omino__head">
          <circle cx="32" cy="31" r="13" fill="#fed7aa" />

          {/* Ears */}
          <circle cx="19" cy="32" r="2.5" fill="#fdba74" />
          <circle cx="45" cy="32" r="2.5" fill="#fdba74" />

          {/* Eyes (animated blink) */}
          <g className="omino__eyes">
            <circle cx="27.5" cy="30" r="1.8" fill="#1e293b" />
            <circle cx="36.5" cy="30" r="1.8" fill="#1e293b" />
          </g>

          {/* Cheeks */}
          <ellipse cx="25" cy="33.5" rx="2" ry="1.2" fill="#f87171" opacity="0.45" />
          <ellipse cx="39" cy="33.5" rx="2" ry="1.2" fill="#f87171" opacity="0.45" />

          {/* Smile */}
          <path d="M29,34.5 Q32,37.5 35,34.5" fill="none" stroke="#1e293b" strokeWidth="1.2" strokeLinecap="round" />

          {/* Accessory / Hat */}
          {renderAccessory()}
        </g>
      </svg>
    </div>
  );
}
