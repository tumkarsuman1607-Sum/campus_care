import { useCallback, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { Navbar, type ActiveRoute } from './components/Navbar';
import { AdminDashboard } from './pages/AdminDashboard';
import { AuthPage } from './pages/AuthPage';
import { StudentDashboard } from './pages/StudentDashboard';
import { SubmitComplaintPage } from './pages/SubmitComplaintPage';
import type { UserProfile } from './types/portal';

export default function App() {
  // Hold Bearer token strictly in memory (no localStorage/sessionStorage persistence)
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [activeRoute, setActiveRoute] = useState<ActiveRoute>('login-student');

  const handleAuthenticated = useCallback(
    (newToken: string, profile: UserProfile) => {
      setToken(newToken);
      setUser(profile);
      setActiveRoute(
        profile.role === 'admin' ? 'admin-dashboard' : 'student-dashboard'
      );
    },
    []
  );

  const handleSignOut = useCallback(() => {
    setToken(null);
    setUser(null);
    setActiveRoute('login-student');
  }, []);

  const viewKey = !user || !token ? activeRoute : `${user.role}-${activeRoute}`;

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col text-slate-900">
        <Navbar
          user={user}
          activeRoute={activeRoute}
          onNavigate={setActiveRoute}
          onSignOut={handleSignOut}
        />

        <div className="flex-1">
          <AnimatePresence mode="wait">
            <motion.div
              key={viewKey}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            >
              {!user || !token ? (
                <AuthPage
                  mode={
                    activeRoute === 'login-admin' || activeRoute === 'register'
                      ? activeRoute
                      : 'login-student'
                  }
                  onNavigate={setActiveRoute}
                  onAuthenticated={handleAuthenticated}
                />
              ) : user.role === 'student' ? (
                activeRoute === 'submit-complaint' ? (
                  <SubmitComplaintPage
                    token={token}
                    user={user}
                    onCancel={() => setActiveRoute('student-dashboard')}
                    onSuccess={() => setActiveRoute('student-dashboard')}
                    onSessionExpired={handleSignOut}
                  />
                ) : (
                  <StudentDashboard
                    token={token}
                    user={user}
                    onOpenSubmitForm={() => setActiveRoute('submit-complaint')}
                    onSessionExpired={handleSignOut}
                  />
                )
              ) : (
                <AdminDashboard
                  token={token}
                  user={user}
                  onSessionExpired={handleSignOut}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <footer className="border-t border-slate-200/80 bg-white/80 backdrop-blur-xs py-5 px-4 sm:px-6">
          <div className="max-w-[1280px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
            <span className="font-medium text-slate-600">Report. Track. Resolve.</span>
            <span>Student Grievance Redressal System</span>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
