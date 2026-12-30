type IconProps = { name: string }

export function Icon({ name }: IconProps) {
  const common = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8 }
  switch (name) {
    case 'chat':
      return (
        <svg {...common}>
          <path d="M5 6h14v9H8l-3 3V6z" />
        </svg>
      )
    case 'lab':
      return (
        <svg {...common}>
          <path d="M8 4h8M10 4v6l-4 8h12l-4-8V4" />
        </svg>
      )
    case 'sim':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="7" />
          <path d="M12 8v4l3 2" />
        </svg>
      )
    case 'hub':
      return (
        <svg {...common}>
          <path d="M4 16l5-8 4 5 3-4 4 7H4z" />
        </svg>
      )
    case 'business':
      return (
        <svg {...common}>
          <path d="M4 19V9h6v10H4zm10 0V5h6v14h-6z" />
        </svg>
      )
    case 'security':
      return (
        <svg {...common}>
          <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z" />
        </svg>
      )
    case 'finance':
      return (
        <svg {...common}>
          <path d="M4 18V8m6 10V5m6 13v-7m4 7H3" />
        </svg>
      )
    case 'connections':
      return (
        <svg {...common}>
          <path d="M8 8h3v3H8zM13 13h3v3h-3z" />
          <path d="M11 9.5h3.5V13M9.5 11v3.5H13" />
        </svg>
      )
    case 'learn':
      return (
        <svg {...common}>
          <path d="M5 6h9v12H5z" />
          <path d="M14 8h5v10h-5" />
          <path d="M8 10h3M8 13h3" />
        </svg>
      )
    case 'settings':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="3" />
          <path d="M12 3v2m0 14v2M3 12h2m14 0h2M5.6 5.6l1.4 1.4m10 10 1.4 1.4m0-12.8-1.4 1.4m-10 10-1.4 1.4" />
        </svg>
      )
    case 'welcome':
      return (
        <svg {...common}>
          <path d="M4 11l8-7 8 7v9H4z" />
        </svg>
      )
    case 'knowledge':
      return (
        <svg {...common}>
          <path d="M5 5h10a3 3 0 0 1 3 3v11H8a3 3 0 0 0-3 3V5z" />
        </svg>
      )
    case 'library':
      return (
        <svg {...common}>
          <path d="M6 4h4v16H6zM12 4h3v16h-3zM17 7h2v13h-2z" />
        </svg>
      )
    case 'devices':
      return (
        <svg {...common}>
          <rect x="4" y="6" width="16" height="10" rx="2" />
          <path d="M9 19h6" />
        </svg>
      )
    case 'team':
      return (
        <svg {...common}>
          <circle cx="9" cy="9" r="3" />
          <circle cx="16" cy="10" r="2.4" />
          <path d="M4 19c1-3 3-4.5 5-4.5S13 16 14 19M14 19c.6-2 2-3 3.5-3 1.4 0 2.6.8 3.2 2.4" />
        </svg>
      )
    case 'relay':
      return (
        <svg {...common}>
          <circle cx="7" cy="8" r="2.4" />
          <circle cx="17" cy="8" r="2.4" />
          <circle cx="12" cy="17" r="2.4" />
          <path d="M9.2 9.2 10.8 15M14.8 9.2 13.2 15M9.4 8h5.2" />
        </svg>
      )
    case 'plans':
      return (
        <svg {...common}>
          <path d="M4 7h16v10H4zM4 10h16" />
        </svg>
      )
    case 'privacy':
      return (
        <svg {...common}>
          <rect x="6" y="11" width="12" height="9" rx="2" />
          <path d="M9 11V8a3 3 0 0 1 6 0v3" />
        </svg>
      )
    case 'world':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8" />
          <path d="M4 12h16M12 4c3 3 3 13 0 16M12 4c-3 3-3 13 0 16" />
        </svg>
      )
    case 'study':
      return (
        <svg {...common}>
          <path d="M5 5h10a3 3 0 0 1 3 3v11H8a3 3 0 0 0-3 3V5z" />
          <path d="M8 8h7M8 12h7" />
        </svg>
      )
    case 'notes':
      return (
        <svg {...common}>
          <path d="M7 4h8l4 4v12H7z" />
          <path d="M15 4v4h4M9 12h6M9 16h6" />
        </svg>
      )
    case 'village':
      return (
        <svg {...common}>
          <path d="M4 11l8-6 8 6v9H4z" />
          <path d="M10 20v-6h4v6" />
        </svg>
      )
    case 'math':
      return (
        <svg {...common}>
          <path d="M6 7h12M6 12h12M6 17h8" />
          <path d="M16 15l3 3m0-3-3 3" />
        </svg>
      )
    case 'construction':
      return (
        <svg {...common}>
          <path d="M4 18h16M7 18V9l5-4 5 4v9" />
        </svg>
      )
    case 'rockets':
      return (
        <svg {...common}>
          <path d="M12 3c3 3 4 7 4 11H8c0-4 1-8 4-11z" />
          <path d="M9 14l-3 5 4-2M15 14l3 5-4-2" />
        </svg>
      )
    case 'space':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="3" />
          <path d="M4 12c3-6 13-6 16 0-3 6-13 6-16 0z" />
        </svg>
      )
    case 'measure':
      return (
        <svg {...common}>
          <path d="M4 16 16 4l4 4L8 20z" />
          <path d="M8 12l2 2M11 9l2 2" />
        </svg>
      )
    case 'satellites':
      return (
        <svg {...common}>
          <rect x="9" y="9" width="6" height="6" rx="1" />
          <path d="M3 10h5M16 10h5M3 14h5M16 14h5" />
          <path d="M12 4v4M12 16v4" />
        </svg>
      )
    case 'gps':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="3" />
          <path d="M12 3v3M12 18v3M3 12h3M18 12h3" />
          <circle cx="12" cy="12" r="8" />
        </svg>
      )
    case 'bridge':
      return (
        <svg {...common}>
          <path d="M4 16c4-8 12-8 16 0" />
          <path d="M7 16v3M17 16v3" />
        </svg>
      )
    case 'machine':
      return (
        <svg {...common}>
          <rect x="4" y="6" width="16" height="12" rx="2" />
          <path d="M8 10h3M8 14h8M14 10h2" />
        </svg>
      )
    case 'hover':
      return (
        <svg {...common}>
          <ellipse cx="12" cy="14" rx="8" ry="3" />
          <path d="M6 14c0-4 3-7 6-7s6 3 6 7" />
        </svg>
      )
    case 'craft':
      return (
        <svg {...common}>
          <path d="M12 3l3 7h5l-4 4 2 7-6-4-6 4 2-7-4-4h5z" />
        </svg>
      )
    case 'life-support':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8" />
          <path d="M12 8v8M8 12h8" />
        </svg>
      )
    case 'solar':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4" />
        </svg>
      )
    case 'brokerage':
      return (
        <svg {...common}>
          <path d="M4 18V8l8-4 8 4v10" />
          <path d="M8 18v-5h8v5" />
        </svg>
      )
    case 'everything':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8" />
          <path d="M4 12h16M12 4c3 3 3 13 0 16M12 4c-3 3-3 13 0 16" />
        </svg>
      )
    case 'dimensions':
      return (
        <svg {...common}>
          <path d="M5 16V8l7-4 7 4v8l-7 4-7-4z" />
          <path d="M12 4v16M5 8l7 4 7-4" />
        </svg>
      )
    case 'clock':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8" />
          <path d="M12 8v4l3 2" />
        </svg>
      )
    case 'life':
      return (
        <svg {...common}>
          <path d="M12 20c4-3 6-6 6-9a6 6 0 0 0-12 0c0 3 2 6 6 9z" />
          <path d="M12 11v5" />
        </svg>
      )
    case 'battery':
      return (
        <svg {...common}>
          <rect x="4" y="8" width="14" height="8" rx="1.5" />
          <path d="M18 10.5h2v3h-2" />
          <path d="M7 12h4" />
        </svg>
      )
    case 'cosmos':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="2" />
          <path d="M12 4v3M12 17v3M4 12h3M17 12h3" />
          <circle cx="12" cy="12" r="7" />
        </svg>
      )
    case 'terraform':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="7" />
          <path d="M6 13c2-2 4-1 6 0s4 2 6 0" />
        </svg>
      )
    case 'forge':
      return (
        <svg {...common}>
          <path d="M5 18h14" />
          <path d="M8 18V9l4-4 4 4v9" />
        </svg>
      )
    case 'messages':
      return (
        <svg {...common}>
          <path d="M5 6h14v9H9l-4 3z" />
        </svg>
      )
    case 'tabs':
      return (
        <svg {...common}>
          <path d="M4 7h7v4H4zM13 7h7v4h-7zM4 13h7v4H4zM13 13h7v4h-7z" />
        </svg>
      )
    case 'watch':
      return (
        <svg {...common}>
          <rect x="4" y="6" width="16" height="12" rx="2" />
          <path d="M10 10l5 2-5 2z" />
        </svg>
      )
    case 'files':
      return (
        <svg {...common}>
          <path d="M7 4h7l4 4v12H7z" />
          <path d="M14 4v4h4" />
        </svg>
      )
    case 'more':
      return (
        <svg {...common}>
          <circle cx="6" cy="12" r="1.4" fill="currentColor" />
          <circle cx="12" cy="12" r="1.4" fill="currentColor" />
          <circle cx="18" cy="12" r="1.4" fill="currentColor" />
        </svg>
      )
    default:
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="7" />
        </svg>
      )
  }
}
