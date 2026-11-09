/**
 * Hand-drawn 24×24 stroke icons (original to this kit, CC0). Each icon is
 * decorative; buttons supply their own accessible labels.
 */
type IconProps = React.SVGProps<SVGSVGElement> & { size?: number };

function icon(paths: React.ReactNode) {
  return function Icon({ size = 18, ...props }: IconProps) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
        focusable={false}
        {...props}
      >
        {paths}
      </svg>
    );
  };
}

export const PointerIcon = icon(<path d="M5 3l14 7-6 2-2 6z" />);
export const WallIcon = icon(
  <>
    <path d="M4 20V8l8-4 8 4v12" />
    <circle cx="4" cy="20" r="1.5" />
    <circle cx="20" cy="20" r="1.5" />
  </>,
);
export const DoorIcon = icon(
  <>
    <path d="M3 21h4V5h10v16h4" />
    <circle cx="14" cy="13" r="0.8" fill="currentColor" />
  </>,
);
export const WindowIcon = icon(
  <>
    <rect x="4" y="4" width="16" height="16" rx="1" />
    <path d="M12 4v16M4 12h16" />
  </>,
);
export const RoomIcon = icon(
  <>
    <rect x="4" y="4" width="16" height="16" />
    <path d="M9 4v5H4" />
  </>,
);
export const UndoIcon = icon(<path d="M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3" />);
export const RedoIcon = icon(<path d="M15 14l5-5-5-5M20 9H10a6 6 0 000 12h3" />);
export const TrashIcon = icon(<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />);
export const RotateIcon = icon(<path d="M20 12a8 8 0 11-2.3-5.7M20 4v5h-5" />);
export const ShareIcon = icon(
  <>
    <circle cx="18" cy="5" r="2.5" />
    <circle cx="6" cy="12" r="2.5" />
    <circle cx="18" cy="19" r="2.5" />
    <path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4" />
  </>,
);
export const DownloadIcon = icon(<path d="M12 4v11M7 10l5 5 5-5M5 20h14" />);
export const ImageIcon = icon(
  <>
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <circle cx="9" cy="10" r="2" />
    <path d="M21 16l-5-5-9 9" />
  </>,
);
export const ListIcon = icon(<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" />);
export const CubeIcon = icon(<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12L4 7.5M12 12v9" />);
export const PlanIcon = icon(
  <>
    <rect x="3" y="3" width="18" height="18" rx="1" />
    <path d="M3 12h7v9M14 3v6h7" />
  </>,
);
export const SplitIcon = icon(
  <>
    <rect x="3" y="4" width="18" height="16" rx="1" />
    <path d="M12 4v16" />
  </>,
);
export const OrbitIcon = icon(
  <>
    <circle cx="12" cy="12" r="3" />
    <ellipse cx="12" cy="12" rx="10" ry="4.5" />
  </>,
);
export const TopViewIcon = icon(
  <>
    <rect x="5" y="9" width="14" height="11" />
    <path d="M12 2v5M9.5 4.5L12 7l2.5-2.5" />
  </>,
);
export const WalkIcon = icon(
  <>
    <circle cx="13" cy="4" r="2" />
    <path d="M9 21l2-6 3 3v3M7 12l3-4h4l2 4 3 1M11 15l1-5" />
  </>,
);
export const PlusIcon = icon(<path d="M12 5v14M5 12h14" />);
export const CopyIcon = icon(
  <>
    <rect x="8" y="8" width="12" height="12" rx="2" />
    <path d="M16 8V5a1 1 0 00-1-1H5a1 1 0 00-1 1v10a1 1 0 001 1h3" />
  </>,
);
export const PencilIcon = icon(<path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4" />);
export const CloseIcon = icon(<path d="M6 6l12 12M18 6L6 18" />);
export const ArrowLeftIcon = icon(<path d="M19 12H5M11 6l-6 6 6 6" />);
export const SofaIcon = icon(<path d="M4 11V8a2 2 0 012-2h12a2 2 0 012 2v3M3 11h3v4h12v-4h3v6H3zM5 17v2M19 17v2" />);
export const SlidersIcon = icon(
  <path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M14 4v4M8 10v4M16 16v4" />,
);
export const MagnetIcon = icon(<path d="M6 3v8a6 6 0 0012 0V3h-4v8a2 2 0 01-4 0V3zM6 7h4M14 7h4" />);
export const GaugeIcon = icon(<path d="M4 18a8 8 0 1116 0M12 14l4-5" />);
export const CheckIcon = icon(<path d="M5 12l5 5 9-10" />);
export const AlertIcon = icon(<path d="M12 4l9 16H3zM12 10v4M12 17h.01" />);
export const ChevronUpIcon = icon(<path d="M6 15l6-6 6 6" />);
export const ChevronDownIcon = icon(<path d="M6 9l6 6 6-6" />);
export const ChevronLeftIcon = icon(<path d="M15 6l-6 6 6 6" />);
export const ChevronRightIcon = icon(<path d="M9 6l6 6-6 6" />);
export const LogoIcon = icon(
  <>
    <path d="M3 10l9-6 9 6v10H3z" />
    <path d="M9 20v-6h6v6" />
  </>,
);
export const MinusIcon = icon(<path d="M5 12h14" />);
export const FitIcon = icon(<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />);
export const SearchIcon = icon(
  <>
    <circle cx="11" cy="11" r="6.5" />
    <path d="M20 20l-4.2-4.2" />
  </>,
);
export const LogOutIcon = icon(<path d="M15 4h3a2 2 0 012 2v12a2 2 0 01-2 2h-3M10 16l-4-4 4-4M6 12h10" />);
export const SparkleIcon = icon(<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.7 2.3L22 19l-2.3.7L19 22l-.7-2.3L16 19l2.3-.7z" />);
export const LayersIcon = icon(<path d="M12 3l9 5-9 5-9-5zM3 13l9 5 9-5" />);
export const RulerIcon = icon(<path d="M3 17L17 3l4 4L7 21zM7 13l2 2M10 10l2 2M13 7l2 2" />);
