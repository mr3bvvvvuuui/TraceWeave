import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Svg({ size = 15, children, ...rest }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.45}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...rest}
    >
      {children}
    </svg>
  );
}

/** Original TraceWeave geometric brand mark: intertwined trace nodes inside a square frame. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      width={18}
      height={18}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <rect x="2" y="2" width="20" height="20" rx="5" fill="var(--bg-surface-active)" stroke="var(--border-strong)" strokeWidth="1.5" />
      <path d="M6.5 8.5H13.5L17.5 15.5" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M6.5 15.5L10.5 11.5M13.5 8.5L17.5 8.5" stroke="var(--text-primary)" strokeWidth="1.75" strokeLinecap="round" />
      <circle cx="6.5" cy="8.5" r="1.5" fill="var(--accent)" />
      <circle cx="17.5" cy="15.5" r="1.5" fill="var(--accent)" />
      <circle cx="6.5" cy="15.5" r="1.4" fill="var(--text-primary)" />
    </svg>
  );
}

export const IconDashboard = (p: IconProps) => (
  <Svg {...p}><rect x="2" y="2" width="5" height="5" rx="1" /><rect x="9" y="2" width="5" height="3.5" rx="1" /><rect x="9" y="7.5" width="5" height="6.5" rx="1" /><rect x="2" y="9" width="5" height="5" rx="1" /></Svg>
);
export const IconFolder = (p: IconProps) => (
  <Svg {...p}><path d="M2 4.5a1 1 0 0 1 1-1h3.5l1.5 1.8H13a1 1 0 0 1 1 1V12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V4.5Z" /></Svg>
);
export const IconFileBinary = (p: IconProps) => (
  <Svg {...p}><path d="M4 2.2h5.2L12.8 5.8V13a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V3.2a1 1 0 0 1 1-1Z" /><path d="M9 2.3V6h3.7M5.5 8.7h2M9.5 8.7h1M5.5 11h1M8.5 11h2" /></Svg>
);
export const IconCpu = (p: IconProps) => (
  <Svg {...p}><rect x="4.5" y="4.5" width="7" height="7" rx="1" /><path d="M6.5 2v2.5M9.5 2v2.5M6.5 11.5V14M9.5 11.5V14M2 6.5h2.5M2 9.5h2.5M11.5 6.5H14M11.5 9.5H14" /></Svg>
);
export const IconText = (p: IconProps) => (
  <Svg {...p}><path d="M2.5 4h11M2.5 7.3h7.5M2.5 10.6h9.5M2.5 13.5h5.5" /></Svg>
);
export const IconMemory = (p: IconProps) => (
  <Svg {...p}><rect x="2" y="4.5" width="12" height="7" rx="1" /><path d="M4.5 7v2M7 7v2M9.5 7v2M11.5 7v2M4 11.5V13M8 11.5V13M12 11.5V13" /></Svg>
);
export const IconActivity = (p: IconProps) => (
  <Svg {...p}><path d="M1.8 8.3h3l1.7-4.5 2.7 8.4 1.8-3.9h3.2" /></Svg>
);
export const IconTimeline = (p: IconProps) => (
  <Svg {...p}><path d="M3 2.5v11" /><circle cx="3" cy="4.5" r="1.2" fill="currentColor" /><circle cx="3" cy="8.5" r="1.2" fill="currentColor" /><circle cx="3" cy="12" r="1.2" fill="currentColor" /><path d="M6.2 4.5H13M6.2 8.5h5M6.2 12H11.5" /></Svg>
);
export const IconDiff = (p: IconProps) => (
  <Svg {...p}><rect x="2" y="2.5" width="5" height="11" rx="1" /><rect x="9" y="2.5" width="5" height="11" rx="1" /><path d="M3.6 6h1.8M3.6 8.5h1.8M10.6 6h1.8M11.5 5.1v1.8M10.6 9.5h1.8" /></Svg>
);
export const IconGraph = (p: IconProps) => (
  <Svg {...p}><circle cx="4" cy="4" r="1.7" /><circle cx="12" cy="5.5" r="1.7" /><circle cx="6.5" cy="12" r="1.7" /><path d="M5.6 4.4 10.3 5.2M4.7 5.6l1.3 4.8M10.8 6.8l-3.1 3.9" /></Svg>
);
export const IconReport = (p: IconProps) => (
  <Svg {...p}><path d="M3.5 2.2h6l3 3v8a1 1 0 0 1-1 1h-8a1 1 0 0 1-1-1V3.2a1 1 0 0 1 1-1Z" /><path d="M9.3 2.3v3h3.1M5.5 8h5M5.5 10.5h3.8" /></Svg>
);
export const IconSettings = (p: IconProps) => (
  <Svg {...p}><circle cx="8" cy="8" r="2.2" /><path d="M8 2v1.6M8 12.4V14M2 8h1.6M12.4 8H14M3.7 3.7l1.2 1.2M11.1 11.1l1.2 1.2M12.3 3.7l-1.2 1.2M4.9 11.1l-1.2 1.2" /></Svg>
);
export const IconSearch = (p: IconProps) => (
  <Svg {...p}><circle cx="7.2" cy="7.2" r="4.4" /><path d="M10.6 10.6 13.7 13.7" /></Svg>
);
export const IconX = (p: IconProps) => (
  <Svg {...p}><path d="M4 4l8 8M12 4l-8 8" /></Svg>
);
export const IconChevronRight = (p: IconProps) => (
  <Svg {...p}><path d="M6 3.5l4.5 4.5L6 12.5" /></Svg>
);
export const IconChevronDown = (p: IconProps) => (
  <Svg {...p}><path d="M3.5 6l4.5 4.5L12.5 6" /></Svg>
);
export const IconChevronUp = (p: IconProps) => (
  <Svg {...p}><path d="M3.5 10l4.5-4.5L12.5 10" /></Svg>
);
export const IconPanelLeft = (p: IconProps) => (
  <Svg {...p}><rect x="2" y="2.5" width="12" height="11" rx="1.2" /><path d="M5.7 2.5v11" /></Svg>
);
export const IconPanelRight = (p: IconProps) => (
  <Svg {...p}><rect x="2" y="2.5" width="12" height="11" rx="1.2" /><path d="M10.3 2.5v11" /></Svg>
);
export const IconRefresh = (p: IconProps) => (
  <Svg {...p}><path d="M13 8a5 5 0 1 1-1.3-3.4" /><path d="M13 2.8v2.6h-2.6" /></Svg>
);
export const IconPlus = (p: IconProps) => (
  <Svg {...p}><path d="M8 3v10M3 8h10" /></Svg>
);
export const IconUpload = (p: IconProps) => (
  <Svg {...p}><path d="M8 10.5V2.8M5 5.6 8 2.6l3 3" /><path d="M2.5 11.2v1.3a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1v-1.3" /></Svg>
);
export const IconDownload = (p: IconProps) => (
  <Svg {...p}><path d="M8 2.8v7.6M5 7.4l3 3 3-3" /><path d="M2.5 11.2v1.3a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1v-1.3" /></Svg>
);
export const IconCopy = (p: IconProps) => (
  <Svg {...p}><rect x="5.5" y="5.5" width="8" height="8" rx="1" /><path d="M3.5 10.5H3a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1h6.5a1 1 0 0 1 1 1v.5" /></Svg>
);
export const IconAlertTriangle = (p: IconProps) => (
  <Svg {...p}><path d="M8 2.4 14 13H2L8 2.4Z" /><path d="M8 6.4v3.1M8 11.4h.01" /></Svg>
);
export const IconInfo = (p: IconProps) => (
  <Svg {...p}><circle cx="8" cy="8" r="5.8" /><path d="M8 7.2v3.6M8 5.1h.01" /></Svg>
);
export const IconCheckCircle = (p: IconProps) => (
  <Svg {...p}><circle cx="8" cy="8" r="5.8" /><path d="M5.5 8.1l1.7 1.7 3.4-3.6" /></Svg>
);
export const IconShield = (p: IconProps) => (
  <Svg {...p}><path d="M8 2 13 4v4.1c0 3-2.1 5-5 5.9-2.9-.9-5-2.9-5-5.9V4l5-2Z" /><path d="M6.2 8.1l1.3 1.3 2.5-2.6" /></Svg>
);
export const IconTerminal = (p: IconProps) => (
  <Svg {...p}><rect x="2" y="2.8" width="12" height="10.4" rx="1.2" /><path d="M4.8 6.2 7 8l-2.2 1.8M8.3 9.8h2.8" /></Svg>
);
export const IconBell = (p: IconProps) => (
  <Svg {...p}><path d="M11.8 10.5H4.2l1-1.7V6.6a2.8 2.8 0 0 1 5.6 0v2.2l1 1.7Z" /><path d="M6.8 12.2a1.3 1.3 0 0 0 2.4 0" /></Svg>
);
export const IconSun = (p: IconProps) => (
  <Svg {...p}><circle cx="8" cy="8" r="2.7" /><path d="M8 1.8v1.5M8 12.7v1.5M1.8 8h1.5M12.7 8h1.5M3.6 3.6l1.1 1.1M11.3 11.3l1.1 1.1M12.4 3.6l-1.1 1.1M4.7 11.3l-1.1 1.1" /></Svg>
);
export const IconMoon = (p: IconProps) => (
  <Svg {...p}><path d="M12.8 9.6A5.2 5.2 0 1 1 6.4 3.2a4.3 4.3 0 0 0 6.4 6.4Z" /></Svg>
);
export const IconSwap = (p: IconProps) => (
  <Svg {...p}><path d="M3 5.5h10M10.5 3 13 5.5 10.5 8M13 10.5H3M5.5 8 3 10.5 5.5 13" /></Svg>
);
export const IconZoomIn = (p: IconProps) => (
  <Svg {...p}><circle cx="7.2" cy="7.2" r="4.4" /><path d="M7.2 5.2v4M5.2 7.2h4M10.6 10.6l3 3" /></Svg>
);
export const IconZoomOut = (p: IconProps) => (
  <Svg {...p}><circle cx="7.2" cy="7.2" r="4.4" /><path d="M5.2 7.2h4M10.6 10.6l3 3" /></Svg>
);
export const IconFit = (p: IconProps) => (
  <Svg {...p}><path d="M2.5 6V3.2a.7.7 0 0 1 .7-.7H6M10 2.5h2.8a.7.7 0 0 1 .7.7V6M13.5 10v2.8a.7.7 0 0 1-.7.7H10M6 13.5H3.2a.7.7 0 0 1-.7-.7V10" /></Svg>
);
export const IconCommand = (p: IconProps) => (
  <Svg {...p}><path d="M5.5 5.5v5a1.5 1.5 0 1 1-1.5-1.5h8a1.5 1.5 0 1 1-1.5 1.5v-5A1.5 1.5 0 1 1 12 7H4a1.5 1.5 0 1 1 1.5-1.5Z" /></Svg>
);
export const IconKeyboard = (p: IconProps) => (
  <Svg {...p}><rect x="1.8" y="3.5" width="12.4" height="9" rx="1.2" /><path d="M4.2 6.5h1M7.5 6.5h1M10.8 6.5h1M4.2 9.5h7.6" /></Svg>
);
export const IconPlay = (p: IconProps) => (
  <Svg {...p}><path d="M4.5 3.2 12.5 8l-8 4.8V3.2Z" /></Svg>
);
export const IconTrash = (p: IconProps) => (
  <Svg {...p}><path d="M3 4.5h10M6.2 4.5V3h3.6v1.5M4.5 4.5l.6 8.3a1 1 0 0 0 1 .9h3.8a1 1 0 0 0 1-.9l.6-8.3" /></Svg>
);
export const IconExternal = (p: IconProps) => (
  <Svg {...p}><path d="M9.5 2.5h4v4M13.3 2.7 7.5 8.5M12 9.2V13a.8.8 0 0 1-.8.8H3.2a.8.8 0 0 1-.8-.8V5a.8.8 0 0 1 .8-.8H7" /></Svg>
);
