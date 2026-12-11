import type { UserProfile } from '../types/portal';

export type ActiveRoute =
  | 'login-student'
  | 'login-admin'
  | 'register'
  | 'student-dashboard'
  | 'submit-complaint'
  | 'admin-dashboard';

interface NavbarProps {
  user: UserProfile | null;
  activeRoute: ActiveRoute;
  onNavigate: (route: ActiveRoute) => void;
  onSignOut: () => void;
}

export function Navbar({
  user,
  activeRoute,
  onNavigate,
  onSignOut,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() =>
            onNavigate(
              user
                ? user.role === 'admin'
                  ? 'admin-dashboard'
                  : 'student-dashboard'
                : 'login-student'
            )
          }
          className="inline-flex items-center gap-2 text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 hover:text-blue-800 transition-colors duration-150 cursor-pointer"
        >
          <span aria-hidden="true">🏛️</span>
          <span>CampusCare</span>
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {!user && (
            <>
              <button
                type="button"
                onClick={() => onNavigate('login-student')}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors duration-150 cursor-pointer ${
                  activeRoute === 'login-student'
                    ? 'text-blue-800 underline underline-offset-8 decoration-2'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Student Sign In
              </button>
              <button
                type="button"
                onClick={() => onNavigate('register')}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors duration-150 cursor-pointer ${
                  activeRoute === 'register'
                    ? 'text-blue-800 underline underline-offset-8 decoration-2'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Student Register
              </button>
              <button
                type="button"
                onClick={() => onNavigate('login-admin')}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors duration-150 cursor-pointer ${
                  activeRoute === 'login-admin'
                    ? 'text-blue-800 underline underline-offset-8 decoration-2'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Admin Console
              </button>
            </>
          )}

          {user?.role === 'student' && (
            <>
              <button
                type="button"
                onClick={() => onNavigate('student-dashboard')}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors duration-150 cursor-pointer ${
                  activeRoute === 'student-dashboard'
                    ? 'text-blue-800 underline underline-offset-8 decoration-2'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                My Dashboard
              </button>
              <button
                type="button"
                onClick={() => onNavigate('submit-complaint')}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors duration-150 cursor-pointer ${
                  activeRoute === 'submit-complaint'
                    ? 'text-blue-800 underline underline-offset-8 decoration-2'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Submit Complaint
              </button>
            </>
          )}

          {user?.role === 'admin' && (
            <button
              type="button"
              onClick={() => onNavigate('admin-dashboard')}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors duration-150 cursor-pointer ${
                activeRoute === 'admin-dashboard'
                  ? 'text-blue-800 underline underline-offset-8 decoration-2'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Grievance Registry
            </button>
          )}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center shrink-0">
          {!user ? (
            <button
              type="button"
              onClick={() =>
                onNavigate(activeRoute === 'register' ? 'login-student' : 'register')
              }
              className="px-4 py-2 text-sm font-semibold text-white bg-blue-800 hover:bg-blue-900 active:scale-[0.98] rounded-lg shadow-xs transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800"
            >
              {activeRoute === 'register' ? 'Sign In' : 'Register USN'}
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignOut}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100/80 hover:bg-slate-200/80 border border-slate-200 active:scale-[0.98] rounded-lg transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800"
            >
              Sign Out
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
