'use client';

import { useApp } from '@legacy/components/AppFrame';
import Dashboard from '@legacy/pages/Dashboard';
import Settings from '@legacy/pages/Settings';

export function DashboardRoute() {
  const { user } = useApp();
  return <Dashboard user={user} />;
}

export function SettingsRoute() {
  const { user, setUser, leave } = useApp();
  return <Settings user={user} onUserChanged={setUser} onDeleted={leave} />;
}

import Verify from '@legacy/pages/Verify';

// Verifying also signs the person in; /app then picks the session up itself.
export function VerifyRoute() {
  return <Verify onSignedIn={() => {}} />;
}
