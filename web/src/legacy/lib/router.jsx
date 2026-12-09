'use client';

/**
 * react-router's API, on top of next/navigation.
 *
 * The signed-in screens were written against react-router with basename /app
 * and paths like '/history'. This keeps that vocabulary working so the pages
 * do not each have to be rewritten, while the routing underneath is Next's.
 */
import NextLink from 'next/link';
import { usePathname, useRouter, useSearchParams as useNextSearchParams } from 'next/navigation';

const BASE = '/app';

// Addresses that live outside the signed-in app: the public encyclopedia is
// the site's own page, and the admin panel is still served by Express.
const OUTSIDE = [/^\/guide(?:[/?#]|$)/, /^\/explore(?:[/?#]|$)/];
const HARD = [/^\/app\/admin(?:[/?#]|$)/];

export function withBase(to) {
  if (typeof to !== 'string' || !to.startsWith('/')) return to;
  if (OUTSIDE.some((r) => r.test(to))) return to;
  if (to === '/admin' || to.startsWith('/admin/')) return BASE + to;
  if (to === BASE || to.startsWith(BASE + '/') || to.startsWith(BASE + '?')) return to;
  return to === '/' ? BASE : BASE + to;
}

const stripBase = (p) => (p.startsWith(BASE) ? p.slice(BASE.length) || '/' : p);

export function Link({ to, children, ...props }) {
  const href = withBase(to);
  // A full navigation for pages Next does not own, so it never tries to fetch
  // an RSC payload from Express.
  if (typeof href === 'string' && HARD.some((r) => r.test(href))) {
    return <a href={href} {...props}>{children}</a>;
  }
  return <NextLink href={href} {...props}>{children}</NextLink>;
}

export function NavLink({ to, end, className, children, ...props }) {
  const pathname = stripBase(usePathname() || '/');
  const target = to.split('?')[0];
  const isActive = end ? pathname === target : pathname === target || pathname.startsWith(target + '/');
  const cls = typeof className === 'function' ? className({ isActive }) : className;
  const kids = typeof children === 'function' ? children({ isActive }) : children;
  return (
    <NextLink href={withBase(to)} className={cls} aria-current={isActive ? 'page' : undefined} {...props}>
      {kids}
    </NextLink>
  );
}

export function useLocation() {
  const pathname = stripBase(usePathname() || '/');
  const sp = useNextSearchParams();
  const search = sp?.toString() ? `?${sp.toString()}` : '';
  return { pathname, search };
}

export function useNavigate() {
  const router = useRouter();
  return (to, opts = {}) => {
    if (typeof to === 'number') return router.back();
    const href = withBase(to);
    if (HARD.some((r) => r.test(href))) return window.location.assign(href);
    return opts.replace ? router.replace(href) : router.push(href);
  };
}

export function useSearchParams() {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useNextSearchParams();
  const setParams = (next, opts = {}) => {
    const qs = new URLSearchParams(next).toString();
    const url = qs ? `${pathname}?${qs}` : pathname;
    return opts.replace ? router.replace(url) : router.push(url);
  };
  return [sp ?? new URLSearchParams(), setParams];
}
