export type IconName =
  | "today"
  | "time"
  | "calendar"
  | "settings"
  | "shield"
  | "arrow"
  | "check"
  | "plus"
  | "download"
  | "trash"
  | "lock"
  | "eye"
  | "moon"
  | "sun"
  | "mic"
  | "stop"
  | "pause"
  | "play"
  | "close";

export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 20 20",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.2,
    "aria-hidden": true as const,
  };
  switch (name) {
    case "today":
      return (
        <svg {...common}>
          <path d="M3 16.5h14M5 16.5V9l5-4.5L15 9v7.5M8 16.5v-4h4v4" />
        </svg>
      );
    case "time":
      return (
        <svg {...common}>
          <path d="M2.5 10h15M10 5.5V14M15 7.5l2.5 2.5L15 12.5" />
        </svg>
      );
    case "calendar":
      return (
        <svg {...common}>
          <rect x="3" y="4.5" width="14" height="12" rx="0.5" />
          <path d="M3 8h14M6.5 3v3M13.5 3v3" />
        </svg>
      );
    case "settings":
      return (
        <svg {...common}>
          <path d="M3 6h14M3 10h14M3 14h14" />
          <circle cx="7" cy="6" r="1.5" fill="currentColor" stroke="none" />
          <circle cx="13" cy="10" r="1.5" fill="currentColor" stroke="none" />
          <circle cx="8" cy="14" r="1.5" fill="currentColor" stroke="none" />
        </svg>
      );
    case "shield":
      return (
        <svg {...common}>
          <path d="M10 2.5 16 5v5c0 3.4-2.4 6.3-6 7.5-3.6-1.2-6-4.1-6-7.5V5l6-2.5Z" />
          <path d="M7.5 10 9 11.5l3.5-3.5" />
        </svg>
      );
    case "arrow":
      return (
        <svg {...common}>
          <path d="M3 10h13M12 5.5 16.5 10 12 14.5" />
        </svg>
      );
    case "check":
      return (
        <svg {...common}>
          <path d="m4 10.5 3.5 3.5L16 5.5" />
        </svg>
      );
    case "plus":
      return (
        <svg {...common}>
          <path d="M10 4v12M4 10h12" />
        </svg>
      );
    case "download":
      return (
        <svg {...common}>
          <path d="M10 3v9M6 8.5l4 4 4-4M4 15.5h12" />
        </svg>
      );
    case "trash":
      return (
        <svg {...common}>
          <path d="M4 6h12M7 6V3.5h6V6M6 6l1 11h6l1-11M9 9v5M11 9v5" />
        </svg>
      );
    case "lock":
      return (
        <svg {...common}>
          <rect x="4.5" y="8.5" width="11" height="8" rx="1" />
          <path d="M7 8.5V6a3 3 0 0 1 6 0v2.5" />
        </svg>
      );
    case "eye":
      return (
        <svg {...common}>
          <path d="M2.5 10s2.8-4.5 7.5-4.5 7.5 4.5 7.5 4.5-2.8 4.5-7.5 4.5S2.5 10 2.5 10Z" />
          <circle cx="10" cy="10" r="2" />
        </svg>
      );
    case "moon":
      return (
        <svg {...common}>
          <path d="M15.5 12.5A6 6 0 0 1 7.5 4a6.5 6.5 0 1 0 8 8.5Z" />
        </svg>
      );
    case "sun":
      return (
        <svg {...common}>
          <circle cx="10" cy="10" r="3" />
          <path d="M10 2v2M10 16v2M2 10h2M16 10h2M4.5 4.5l1.5 1.5M14 14l1.5 1.5M15.5 4.5 14 6M6 14l-1.5 1.5" />
        </svg>
      );
    case "mic":
      return (
        <svg {...common}>
          <rect x="7" y="2.5" width="6" height="10" rx="3" />
          <path d="M4.5 9.5a5.5 5.5 0 0 0 11 0M10 15v2.5M7 17.5h6" />
        </svg>
      );
    case "stop":
      return (
        <svg {...common}>
          <rect x="5" y="5" width="10" height="10" rx="1.5" fill="currentColor" stroke="none" />
        </svg>
      );
    case "pause":
      return (
        <svg {...common}>
          <path d="M7 4.5v11M13 4.5v11" />
        </svg>
      );
    case "play":
      return (
        <svg {...common}>
          <path d="M6.5 4.5 15 10l-8.5 5.5v-11Z" />
        </svg>
      );
    case "close":
      return (
        <svg {...common}>
          <path d="m5 5 10 10M15 5 5 15" />
        </svg>
      );
    default:
      return null;
  }
}
