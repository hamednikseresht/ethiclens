'use client';

import { Suspense, useEffect, useState } from 'react';
import { api, setCsrf } from '@legacy/lib/api';
import { bindCacheUser, cacheMeta, clearOfflineCache, readMeta } from '@legacy/lib/offline';
import { AppShell } from '@legacy/components/AppShell';
import { applyTheme, getTheme } from '@legacy/lib/theme';

/**
 * Sign-in gate and shell for everything under /app.
 *
 * This is what App.jsx did before the move: fetch the session once, send
 * people who are not signed in to /login, show the approval message to a
 * pending account, and fetch the schools and gates (names and colours that
 * never change between analyses) once for the session.
 */
const Ctx = { user: null, meta: null };
import { createContext, useContext } from 'react';
const AppContext = createContext(Ctx);
export const useApp = () => useContext(AppContext);

function Spinner() {
  return (
    <div className="bg-background grid min-h-screen place-items-center">
      <span className="border-border border-t-primary size-6 animate-spin rounded-full border-2" />
    </div>
  );
}

export function AppFrame({ children }) {
  const [state, setState] = useState({ loading: true, user: null });
  const [meta, setMeta] = useState(null);

  useEffect(() => { applyTheme(getTheme()); }, []);

  useEffect(() => {
    api.get('/api/auth/me')
      .then((d) => {
        setCsrf(d.csrf);
        if (d.user) bindCacheUser(d.user.id);
        else clearOfflineCache();
        if (!d.user) {
          window.location.replace('/login');
          return;
        }
        setState({ loading: false, user: d.user });
      })
      .catch(() => window.location.replace('/login'));
  }, []);

  useEffect(() => {
    if (state.user?.status !== 'active') return;
    api.get('/api/analyze/meta')
      .then((m) => { cacheMeta(m); setMeta(m); })
      .catch(() => { const cached = readMeta(); if (cached) setMeta(cached); });
  }, [state.user]);

  const leave = () => {
    clearOfflineCache();
    window.location.assign('/login');
  };

  if (state.loading || !state.user) return <Spinner />;

  if (state.user.status !== 'active') {
    return (
      <div className="bg-background grid min-h-screen place-items-center p-5">
        <div className="max-w-sm space-y-3 text-center">
          <h1 className="display">در انتظار تأیید</h1>
          <p className="text-text-3 text-sm leading-loose">
            حساب شما ساخته شده و پس از تأیید مدیر می‌توانید تحلیل کنید.
          </p>
        </div>
      </div>
    );
  }

  return (
    <AppContext.Provider value={{ user: state.user, meta, setUser: (user) => setState((s) => ({ ...s, user })), leave }}>
      <AppShell user={state.user} onSignedOut={leave}>
        <Suspense fallback={<Spinner />}>{children}</Suspense>
      </AppShell>
    </AppContext.Provider>
  );
}
