/**
 * Lightweight hash-based router — no npm package required.
 * Uses window.location.hash (#/) for routing.
 * 
 * When react-router-dom is installed, replace this with BrowserRouter.
 */
import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';

// ─── Types ─────────────────────────────────────────────────────────────────────

interface RouterContextValue {
  path: string;
  params: Record<string, string>;
  navigate: (to: string, options?: { replace?: boolean }) => void;
}

// ─── Context ───────────────────────────────────────────────────────────────────

const RouterContext = createContext<RouterContextValue>({
  path: '/',
  params: {},
  navigate: () => {},
});

// ─── Utilities ─────────────────────────────────────────────────────────────────

function getHash(): string {
  const hash = window.location.hash;
  if (!hash || hash === '#') return '/';
  return hash.slice(1) || '/'; // strip leading '#'
}

/** Match a route pattern to a path. Returns params or null. */
function matchRoute(pattern: string, path: string): Record<string, string> | null {
  const patternParts = pattern.split('/').filter(Boolean);
  const pathParts = path.split('/').filter(Boolean);
  if (patternParts.length !== pathParts.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < patternParts.length; i++) {
    const p = patternParts[i];
    const v = pathParts[i];
    if (p.startsWith(':')) {
      params[p.slice(1)] = decodeURIComponent(v);
    } else if (p !== v) {
      return null;
    }
  }
  return params;
}

// ─── HashRouter Provider ───────────────────────────────────────────────────────

export function HashRouter({ children }: { children: ReactNode }) {
  const [path, setPath] = useState(getHash);
  const [params, setParams] = useState<Record<string, string>>({});

  useEffect(() => {
    const onHashChange = () => setPath(getHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((to: string, options?: { replace?: boolean }) => {
    if (options?.replace) {
      window.location.replace(`#${to}`);
    } else {
      window.location.hash = to;
    }
    setPath(to.split('?')[0]);
  }, []);

  return (
    <RouterContext.Provider value={{ path, params, navigate }}>
      {children}
    </RouterContext.Provider>
  );
}

// ─── Hooks ─────────────────────────────────────────────────────────────────────

export function useNavigate() {
  return useContext(RouterContext).navigate;
}

export function useLocation() {
  const { path } = useContext(RouterContext);
  return { pathname: path };
}

export function useParams<T extends Record<string, string>>(): Partial<T> {
  return useContext(RouterContext).params as Partial<T>;
}

// ─── Route + Routes ─────────────────────────────────────────────────────────────

interface RouteProps {
  path: string;
  element: ReactNode;
}

interface RoutesProps {
  children: ReactNode;
}

export function Routes({ children }: RoutesProps) {
  const { path, navigate } = useContext(RouterContext);

  // Collect route definitions
  const routeElements = Array.isArray(children) ? children : [children];
  for (const child of routeElements as React.ReactElement<RouteProps>[]) {
    if (!child || !child.props) continue;
    const { path: pattern, element } = child.props;
    const matchedParams = matchRoute(pattern, path);
    if (matchedParams !== null) {
      // Inject params into context
      return (
        <RouterContext.Provider value={{ path, params: matchedParams, navigate }}>
          {element}
        </RouterContext.Provider>
      );
    }
  }
  // 404 fallback
  return null;
}

export function Route(_props: RouteProps): null {
  // Used as declarative config inside Routes; not rendered directly.
  return null;
}

// ─── Link ──────────────────────────────────────────────────────────────────────

interface LinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  to: string;
}

export function Link({ to, children, onClick, ...rest }: LinkProps) {
  const navigate = useNavigate();
  return (
    <a
      href={`#${to}`}
      onClick={(e) => {
        e.preventDefault();
        navigate(to);
        onClick?.(e);
      }}
      {...rest}
    >
      {children}
    </a>
  );
}
