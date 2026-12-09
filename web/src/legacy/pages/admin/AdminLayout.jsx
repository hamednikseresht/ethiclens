'use client';

import { useEffect, useRef } from 'react';
import { NavLink, useLocation, useNavigate } from '@legacy/lib/router';
import { useApp } from '@legacy/components/AppFrame';

/**
 * The admin panel's frame.
 *
 * Eleven sections, each its own route rather than a tab in one component.
 * That is what makes /admin/users a link an admin can bookmark or send to
 * another admin, and it means a section's data is fetched when it is opened
 * instead of all eleven on load.
 *
 * The section strip scrolls sideways. Wrapping it to three rows on a phone
 * would push the actual content below the fold on every section.
 */

export const SECTIONS = [
  { to: '/admin',           label: 'نمای کلی' },
  { to: '/admin/ai',         label: 'مدل‌ها' },
  { to: '/admin/prompts',    label: 'دستور تحلیل' },
  { to: '/admin/users',      label: 'کاربران' },
  { to: '/admin/tiers',      label: 'گروه‌ها' },
  { to: '/admin/analyses',   label: 'تحلیل‌ها' },
  { to: '/admin/mail',       label: 'ایمیل' },
  { to: '/admin/categories', label: 'دسته‌بندی' },
  { to: '/admin/guide',      label: 'دانشنامه' },
  { to: '/admin/site',       label: 'سایت' },
  { to: '/admin/audit',      label: 'رخدادها' }
];

export default function AdminLayout({ children }) {
  const { user } = useApp();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'admin';
  const strip = useRef(null);
  const location = useLocation();

  // The strip scrolls sideways, so the current section can start off-screen.
  // Bring it into view whenever the route changes.
  useEffect(() => {
    const on = strip.current?.querySelector('[aria-current="page"]');
    on?.scrollIntoView({ inline: 'center', block: 'nearest' });
  }, [location.pathname, isAdmin]);

  // Mirrors the server's requireAdmin. Without it a non-admin sees a shell of
  // empty sections whose every request comes back 403.
  useEffect(() => { if (!isAdmin) navigate('/', { replace: true }); }, [isAdmin, navigate]);
  if (!isAdmin) return null;

  return (
    <div className="pb-6">
      <header className="mx-auto max-w-xl md:max-w-4xl px-5 pt-6">
        <h1 className="display">پنل مدیریت</h1>
      </header>

      <nav className="sticky z-10 mt-4 border-y border-border bg-background/95 backdrop-blur"
           style={{ top: 'calc(56px + env(safe-area-inset-top, 0px))' }}>
        <div ref={strip} className="mx-auto flex max-w-xl md:max-w-4xl overflow-x-auto px-5 py-2
                        [-ms-overflow-style:none] [scrollbar-width:none]
                        [&::-webkit-scrollbar]:hidden">
          <div className="inline-flex h-10 min-w-max items-center rounded-lg bg-muted p-1">
            {SECTIONS.map(s => (
              <NavLink key={s.to} to={s.to} end={s.to === '/admin'}
                       className={({ isActive }) =>
                         `shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                           isActive
                             ? 'bg-background text-foreground shadow-[var(--shadow-xs)]'
                             : 'text-muted-foreground hover:text-foreground'}`}>
                {s.label}
              </NavLink>
            ))}
          </div>
        </div>
      </nav>

      {/* Its own boundary, inside the layout: each section is a separate
          chunk, and suspending here keeps the heading and the section strip
          on screen while one loads. A boundary further out would blank the
          whole panel and make switching sections feel like a page load. */}
      <div className="mx-auto max-w-xl md:max-w-4xl px-5 pt-5">
        {children}
      </div>
    </div>
  );
}
