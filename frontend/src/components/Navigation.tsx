import { useLocation, useNavigate } from 'react-router-dom';
import {
  Home,
  FileText,
  Search,
  Bookmark,
  Settings,
  Sparkles,
  Library,
} from 'lucide-react';

const NAV_ITEMS = [
  { label: 'Home',       path: '/',             icon: Home },
  { label: 'Collections',path: '/collections',  icon: Library },
  { label: 'Documents',  path: '/documents',    icon: FileText },
  { label: 'Search',     path: '/search',       icon: Search },
  { label: 'Pinned',     path: '/pinned',       icon: Bookmark },
] as const;

export default function Navigation() {
  const location = useLocation();
  const navigate = useNavigate();

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  return (
    <nav
      className="app-nav"
      style={{
        background: 'rgba(255,255,255,0.92)',
        borderBottom: '1px solid var(--border)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          height: '100%',
          maxWidth: 1280,
          margin: '0 auto',
          padding: '0 24px',
        }}
      >
        {/* Brand */}
        <button
          onClick={() => navigate('/')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            padding: '4px 0',
          }}
          aria-label="Go to home"
        >
          <div
            style={{
              width: 28,
              height: 28,
              borderRadius: 8,
              background: 'var(--accent-1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Sparkles size={14} color="white" />
          </div>
          <span
            style={{
              fontWeight: 600,
              fontSize: 15,
              color: 'var(--foreground)',
              letterSpacing: '-0.03em',
            }}
          >
            Knowledge
          </span>
        </button>

        {/* Nav items */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          {NAV_ITEMS.map(({ label, path, icon: Icon }) => {
            const active = isActive(path);
            return (
              <button
                key={path}
                onClick={() => navigate(path)}
                aria-label={label}
                aria-current={active ? 'page' : undefined}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '6px 12px',
                  borderRadius: 8,
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: 14,
                  fontWeight: active ? 600 : 450,
                  fontFamily: 'inherit',
                  color: active ? 'var(--accent-1)' : 'var(--foreground-muted)',
                  background: active ? 'var(--accent-4)' : 'transparent',
                  transition: 'all 0.15s var(--ease-out)',
                  position: 'relative',
                }}
                onMouseEnter={(e) => {
                  if (!active) {
                    const el = e.currentTarget;
                    el.style.background = 'var(--muted)';
                    el.style.color = 'var(--foreground)';
                    el.style.transform = 'translateY(-1px)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!active) {
                    const el = e.currentTarget;
                    el.style.background = 'transparent';
                    el.style.color = 'var(--foreground-muted)';
                    el.style.transform = '';
                  }
                }}
              >
                <Icon size={15} strokeWidth={active ? 2.2 : 1.8} />
                  <span className="hidden sm:inline">{label}</span>
              </button>
            );
          })}
        </div>

        {/* Profile / Settings */}
        <button
          onClick={() => navigate('/settings')}
          aria-label="Settings"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '6px 10px',
            borderRadius: 8,
            border: '1px solid var(--border)',
            background: 'transparent',
            cursor: 'pointer',
            color: 'var(--foreground-muted)',
            transition: 'all 0.15s',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'var(--muted)';
            e.currentTarget.style.color = 'var(--foreground)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'transparent';
            e.currentTarget.style.color = 'var(--foreground-muted)';
          }}
        >
          <div
            style={{
              width: 24,
              height: 24,
              borderRadius: '50%',
              background: 'var(--accent-4)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 11,
              fontWeight: 600,
              color: 'var(--accent-1)',
            }}
          >
            A
          </div>
          <Settings size={14} strokeWidth={1.8} className="hidden sm:inline" />
        </button>
      </div>
    </nav>
  );
}
