import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { AuthPortals, type AuthViewMode } from './components/AuthPortals';
import { AdminPortal } from './components/AdminPortal';
import { LandingPage } from './components/LandingPage';
import { StudentPortal } from './components/StudentPortal';
import { api, clearStoredToken, getStoredToken } from './lib/api';
import type { AuthUser } from './types/cms';

type AppRoute = 'landing' | AuthViewMode | 'portal';

export default function App() {
  const [route, setRoute] = useState<AppRoute>('landing');
  const [user, setUser] = useState<AuthUser | null>(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setInitializing(false);
      return;
    }

    api
      .getMe()
      .then((me) => {
        setUser(me);
        setRoute('portal');
      })
      .catch(() => {
        clearStoredToken();
        setUser(null);
      })
      .finally(() => {
        setInitializing(false);
      });
  }, []);

  function handleAuthenticated(nextUser: AuthUser) {
    setUser(nextUser);
    setRoute('portal');
  }

  function handleLogout() {
    clearStoredToken();
    setUser(null);
    setRoute('landing');
  }

  if (initializing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-600">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-blue-700" aria-hidden="true" />
        <span className="text-sm font-medium">Loading University Complaint Management System...</span>
      </div>
    );
  }

  // Protected portal routes strictly enforce authenticated user role
  if (route === 'portal' && user) {
    if (user.role === 'student') {
      return (
        <StudentPortal
          student={user.profile}
          onProfileUpdate={(profile) => setUser({ role: 'student', profile })}
          onLogout={handleLogout}
        />
      );
    }
    if (user.role === 'admin') {
      return (
        <AdminPortal
          admin={user.profile}
          onProfileUpdate={(profile) => setUser({ role: 'admin', profile })}
          onLogout={handleLogout}
        />
      );
    }
  }

  if (route === 'student-login' || route === 'student-register' || route === 'admin-login') {
    return (
      <AuthPortals
        mode={route}
        onChangeMode={(nextMode) => setRoute(nextMode)}
        onBackHome={() => setRoute('landing')}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  return <LandingPage onNavigate={(nextRoute) => setRoute(nextRoute)} />;
}
