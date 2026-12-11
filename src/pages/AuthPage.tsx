import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, CheckCircle2, KeyRound, ShieldCheck, UserCheck } from 'lucide-react';
import {
  confirmStudentPasswordReset,
  fetchAdminStatus,
  loginAccount,
  registerStudentAccount,
  requestStudentPasswordReset,
  setupInitialAdmin,
} from '../lib/api';
import { DEPARTMENTS, type UserProfile } from '../types/portal';
import type { ActiveRoute } from '../components/Navbar';
import campusHeroBanner from '../assets/images/campus_hero_banner_1796913600971.jpg';

interface AuthPageProps {
  mode: 'login-student' | 'login-admin' | 'register';
  onNavigate: (route: ActiveRoute) => void;
  onAuthenticated: (token: string, user: UserProfile) => void;
}

export function AuthPage({ mode, onNavigate, onAuthenticated }: AuthPageProps) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  // Student registration fields
  const [usn, setUsn] = useState('');
  const [fullName, setFullName] = useState('');
  const [department, setDepartment] = useState('CSE');
  const [email, setEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');

  // Admin first-run setup state
  const [adminNeedsSetup, setAdminNeedsSetup] = useState(false);
  const [adminEmailDefault, setAdminEmailDefault] = useState('admin@campus.edu');
  const [adminSetupName, setAdminSetupName] = useState('Campus Grievance Officer');
  const [adminSetupEmail, setAdminSetupEmail] = useState('admin@campus.edu');
  const [adminSetupPassword, setAdminSetupPassword] = useState('');
  const [checkingAdminStatus, setCheckingAdminStatus] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  // Forgot password state
  const [forgotView, setForgotView] = useState<null | 'student-verify' | 'student-reset' | 'admin-help'>(null);
  const [resetUsn, setResetUsn] = useState('');
  const [resetDept, setResetDept] = useState('CSE');
  const [resetEmail, setResetEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  useEffect(() => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setPassword('');
    setForgotView(null);
    setResetToken('');
    setNewPassword('');
    setConfirmNewPassword('');
  }, [mode]);

  useEffect(() => {
    if (mode !== 'login-admin') return;
    let active = true;
    setCheckingAdminStatus(true);
    fetchAdminStatus()
      .then((res) => {
        if (!active) return;
        setAdminNeedsSetup(res.needsSetup);
        setAdminEmailDefault(res.adminEmail);
        setAdminSetupEmail(res.adminEmail);
        if (!identifier) {
          setIdentifier(res.adminEmail);
        }
      })
      .catch(() => {
        if (active) setAdminNeedsSetup(false);
      })
      .finally(() => {
        if (active) setCheckingAdminStatus(false);
      });
    return () => {
      active = false;
    };
  }, [mode]);

  async function handleLoginSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      const role = mode === 'login-admin' ? 'admin' : 'student';
      const result = await loginAccount({ identifier, password, role });
      onAuthenticated(result.token, result.user);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleAdminSetupSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      const result = await setupInitialAdmin({
        email: adminSetupEmail,
        fullName: adminSetupName,
        password: adminSetupPassword,
      });
      onAuthenticated(result.token, result.user);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to initialize admin.');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleRegisterSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      const result = await registerStudentAccount({
        usn,
        fullName,
        department,
        email,
        password: regPassword,
      });
      onAuthenticated(result.token, result.user);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleForgotVerifySubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsSubmitting(true);
    try {
      const res = await requestStudentPasswordReset({
        usn: resetUsn,
        department: resetDept,
        email: resetEmail,
      });
      setResetToken(res.resetToken);
      setNewPassword('');
      setConfirmNewPassword('');
      setForgotView('student-reset');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to verify student account.');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleConfirmResetSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (newPassword !== confirmNewPassword) {
      setErrorMsg('New passwords do not match. Please re-enter them.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await confirmStudentPasswordReset({
        resetToken,
        newPassword,
      });
      setIdentifier(resetUsn || resetEmail);
      setPassword('');
      setResetToken('');
      setNewPassword('');
      setConfirmNewPassword('');
      setForgotView(null);
      setSuccessMsg(res.message);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reset password.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 lg:py-10">
      <div className="max-w-[860px] mx-auto flex flex-col gap-8">
        {/* Top Institutional Visual Banner */}
        <aside className="relative rounded-2xl overflow-hidden border border-slate-200/90 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.12)] min-h-[300px] sm:min-h-[340px] bg-slate-900">
          {!imgFailed ? (
            <img
              src={campusHeroBanner}
              alt="Modern university campus quadrangle with limestone academic halls and reflection pool at golden hour"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
          ) : (
            <div className="absolute inset-0 w-full h-full bg-gradient-to-br from-slate-800 via-slate-900 to-blue-950" />
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/92 via-slate-950/45 to-slate-950/10 ring-1 ring-inset ring-black/10 flex flex-col justify-end p-6 sm:p-9 text-white">
            <h2 className="text-2xl sm:text-[2rem] leading-tight font-bold tracking-tight mb-2.5 max-w-2xl text-balance">
              Transparent Campus Grievance Redressal
            </h2>
            <p className="text-sm sm:text-base text-slate-200/95 max-w-2xl mb-5 leading-relaxed">
              Submit academic, hostel, laboratory, infrastructure, or campus safety concerns with prioritized tracking and documented administrative action.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-white/20 text-xs sm:text-sm backdrop-blur-[2px]">
              <div>
                <div className="font-semibold text-white">01. USN Verified</div>
                <div className="text-slate-300 mt-0.5">Structured student identity</div>
              </div>
              <div>
                <div className="font-semibold text-white">02. Live Status</div>
                <div className="text-slate-300 mt-0.5">Pending to Resolved tracking</div>
              </div>
              <div>
                <div className="font-semibold text-white">03. Official Remarks</div>
                <div className="text-slate-300 mt-0.5">Direct officer responses</div>
              </div>
            </div>
          </div>
        </aside>

        {/* Sign In / Registration / Admin Auth Panel */}
        <section className="surface-card rounded-2xl p-6 sm:p-10 flex flex-col justify-between">
          <div>
            {/* Role Mode Segmented Switcher */}
            <div className="inline-flex items-center gap-1 p-1 bg-slate-100/90 border border-slate-200/70 rounded-xl mb-8">
              <button
                type="button"
                onClick={() => onNavigate('login-student')}
                className={`px-3.5 py-2 text-sm font-medium rounded-lg transition-all duration-150 whitespace-nowrap cursor-pointer ${
                  mode === 'login-student'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Student Login
              </button>
              <button
                type="button"
                onClick={() => onNavigate('register')}
                className={`px-3.5 py-2 text-sm font-medium rounded-lg transition-all duration-150 whitespace-nowrap cursor-pointer ${
                  mode === 'register'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Student Registration
              </button>
              <button
                type="button"
                onClick={() => onNavigate('login-admin')}
                className={`px-3.5 py-2 text-sm font-medium rounded-lg transition-all duration-150 whitespace-nowrap cursor-pointer ${
                  mode === 'login-admin'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Admin Login
              </button>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="mb-6 p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800"
              >
                {errorMsg}
              </div>
            )}

            {successMsg && (
              <div
                role="status"
                className="mb-6 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-start gap-2.5"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{successMsg}</span>
              </div>
            )}

            {/* Student Login Form / Forgot Password Flow */}
            {mode === 'login-student' && forgotView === null && (
              <div>
                <h1 className="text-2xl sm:text-[2rem] font-bold tracking-tight text-slate-900 mb-2">
                  Student Grievance Sign In
                </h1>
                <p className="text-sm text-slate-600 mb-7 leading-relaxed">
                  Sign in with your registered University Seat Number (USN) or institutional email to file and track grievances.
                </p>

                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  <div>
                    <label
                      htmlFor="student-identifier"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      Email or USN
                    </label>
                    <input
                      id="student-identifier"
                      type="text"
                      required
                      autoComplete="username"
                      placeholder="1VT22CS045 or student@campus.edu"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-slate-50/50 focus:bg-white border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-800/15 focus:border-blue-800"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label
                        htmlFor="student-password"
                        className="block text-sm font-medium text-slate-700"
                      >
                        Password
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setErrorMsg(null);
                          setSuccessMsg(null);
                          setForgotView('student-verify');
                        }}
                        className="text-xs font-semibold text-blue-800 hover:underline cursor-pointer"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <input
                      id="student-password"
                      type="password"
                      required
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-slate-50/50 focus:bg-white border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-800/15 focus:border-blue-800"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-blue-800 hover:bg-blue-900 active:scale-[0.99] disabled:opacity-60 rounded-xl shadow-xs transition-all duration-150 cursor-pointer"
                  >
                    {isSubmitting ? 'Signing In...' : 'Sign In to Student Portal'}
                  </button>
                </form>

                <p className="mt-6 text-sm text-slate-600">
                  New to the portal?{' '}
                  <button
                    type="button"
                    onClick={() => onNavigate('register')}
                    className="font-semibold text-blue-800 hover:underline cursor-pointer"
                  >
                    Register your USN
                  </button>
                </p>
              </div>
            )}

            {/* Student Forgot Password Step 1: Verify Identity */}
            {mode === 'login-student' && forgotView === 'student-verify' && (
              <div>
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg(null);
                    setForgotView(null);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 mb-4 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Back to Student Sign In</span>
                </button>

                <div className="flex items-center gap-2 text-sm font-medium text-blue-800 mb-2">
                  <KeyRound className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Password Recovery · Step 1 of 2</span>
                </div>

                <h1 className="text-2xl sm:text-[2rem] font-bold tracking-tight text-slate-900 mb-2">
                  Reset Student Password
                </h1>
                <p className="text-sm text-slate-600 mb-7 leading-relaxed">
                  Confirm your registered USN, department, and institutional email to verify your account before setting a new password.
                </p>

                <form onSubmit={handleForgotVerifySubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="reset-usn"
                        className="block text-sm font-medium text-slate-700 mb-1.5"
                      >
                        Registered USN
                      </label>
                      <input
                        id="reset-usn"
                        type="text"
                        required
                        placeholder="1VT22CS045"
                        value={resetUsn}
                        onChange={(e) => setResetUsn(e.target.value.toUpperCase())}
                        className="w-full px-3.5 py-2.5 text-sm font-mono uppercase bg-slate-50/50 focus:bg-white border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-800/15 focus:border-blue-800"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="reset-dept"
                        className="block text-sm font-medium text-slate-700 mb-1.5"
                      >
                        Department
                      </label>
                      <select
                        id="reset-dept"
                        value={resetDept}
                        onChange={(e) => setResetDept(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-slate-50/50 focus:bg-white border border-slate-300 rounded-xl text-slate-900 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-800/15 focus:border-blue-800"
                      >
                        {DEPARTMENTS.map((dept) => (
                          <option key={dept} value={dept}>
                            {dept}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="reset-email"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      Registered Email Address
                    </label>
                    <input
                      id="reset-email"
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="rohan.d@campus.edu"
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-slate-50/50 focus:bg-white border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-800/15 focus:border-blue-800"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-blue-800 hover:bg-blue-900 active:scale-[0.99] disabled:opacity-60 rounded-xl shadow-xs transition-all duration-150 cursor-pointer"
                  >
                    {isSubmitting ? 'Verifying Account...' : 'Verify Account & Continue'}
                  </button>
                </form>
              </div>
            )}

            {/* Student Forgot Password Step 2: Set New Password */}
            {mode === 'login-student' && forgotView === 'student-reset' && (
              <div>
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg(null);
                    setForgotView('student-verify');
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 mb-4 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Back to Verification</span>
                </button>

                <div className="flex items-center gap-2 text-sm font-medium text-emerald-700 mb-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Account Verified · Step 2 of 2</span>
                </div>

                <h1 className="text-2xl sm:text-[2rem] font-bold tracking-tight text-slate-900 mb-2">
                  Create New Password
                </h1>
                <p className="text-sm text-slate-600 mb-7 leading-relaxed">
                  Set a new password for <span className="font-mono font-medium text-slate-800">{resetUsn}</span>. Your previous password will be replaced immediately.
                </p>

                <form onSubmit={handleConfirmResetSubmit} className="space-y-4">
                  <div>
                    <label
                      htmlFor="new-password"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      New Password
                    </label>
                    <input
                      id="new-password"
                      type="password"
                      required
                      minLength={6}
                      maxLength={128}
                      autoComplete="new-password"
                      placeholder="Minimum 6 characters"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-slate-50/50 focus:bg-white border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-800/15 focus:border-blue-800"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="confirm-new-password"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      Confirm New Password
                    </label>
                    <input
                      id="confirm-new-password"
                      type="password"
                      required
                      minLength={6}
                      maxLength={128}
                      autoComplete="new-password"
                      placeholder="Re-enter your new password"
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-slate-50/50 focus:bg-white border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-800/15 focus:border-blue-800"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-blue-800 hover:bg-blue-900 active:scale-[0.99] disabled:opacity-60 rounded-xl shadow-xs transition-all duration-150 cursor-pointer"
                  >
                    {isSubmitting ? 'Updating Password...' : 'Update Password'}
                  </button>
                </form>
              </div>
            )}

            {/* Student Registration Form */}
            {mode === 'register' && (
              <div>
                <h1 className="text-2xl sm:text-[2rem] font-bold tracking-tight text-slate-900 mb-2">
                  Create Student Account
                </h1>
                <p className="text-sm text-slate-600 mb-7 leading-relaxed">
                  Register with your University Seat Number to submit complaints and receive official resolution updates.
                </p>

                <form onSubmit={handleRegisterSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="reg-usn"
                        className="block text-sm font-medium text-slate-700 mb-1.5"
                      >
                        USN
                      </label>
                      <input
                        id="reg-usn"
                        type="text"
                        required
                        placeholder="1VT22CS045"
                        value={usn}
                        onChange={(e) => setUsn(e.target.value.toUpperCase())}
                        className="w-full px-3.5 py-2.5 text-sm font-mono uppercase bg-slate-50/50 focus:bg-white border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-800/15 focus:border-blue-800"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="reg-dept"
                        className="block text-sm font-medium text-slate-700 mb-1.5"
                      >
                        Department
                      </label>
                      <select
                        id="reg-dept"
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-slate-50/50 focus:bg-white border border-slate-300 rounded-xl text-slate-900 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-800/15 focus:border-blue-800"
                      >
                        {DEPARTMENTS.map((dept) => (
                          <option key={dept} value={dept}>
                            {dept}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="reg-name"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      Full Name
                    </label>
                    <input
                      id="reg-name"
                      type="text"
                      required
                      placeholder="Rohan Deshmukh"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-slate-50/50 focus:bg-white border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-800/15 focus:border-blue-800"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="reg-email"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      Email Address
                    </label>
                    <input
                      id="reg-email"
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="rohan.d@campus.edu"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-slate-50/50 focus:bg-white border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-800/15 focus:border-blue-800"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="reg-password"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      Password
                    </label>
                    <input
                      id="reg-password"
                      type="password"
                      required
                      minLength={6}
                      autoComplete="new-password"
                      placeholder="Minimum 6 characters"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-slate-50/50 focus:bg-white border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-800/15 focus:border-blue-800"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-blue-800 hover:bg-blue-900 active:scale-[0.99] disabled:opacity-60 rounded-xl shadow-xs transition-all duration-150 cursor-pointer"
                  >
                    {isSubmitting ? 'Creating Account...' : 'Register & Continue'}
                  </button>
                </form>
              </div>
            )}

            {/* Admin Login or First-Run Setup */}
            {mode === 'login-admin' && (
              <div>
                <div className="flex items-center gap-2 text-sm font-medium text-blue-800 mb-2">
                  <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Grievance Redressal Administration</span>
                </div>

                {checkingAdminStatus ? (
                  <div className="py-12 text-sm text-slate-500">
                    Checking administrator configuration...
                  </div>
                ) : adminNeedsSetup ? (
                  <div>
                    <h1 className="text-2xl sm:text-[2rem] font-bold tracking-tight text-slate-900 mb-2">
                      Initialize Admin Account
                    </h1>
                    <p className="text-sm text-slate-600 mb-7 leading-relaxed">
                      Set the primary Grievance Officer password for first-time portal setup. Once claimed, this setup locks automatically.
                    </p>

                    <form onSubmit={handleAdminSetupSubmit} className="space-y-4">
                      <div>
                        <label
                          htmlFor="setup-admin-name"
                          className="block text-sm font-medium text-slate-700 mb-1.5"
                        >
                          Officer Name
                        </label>
                        <input
                          id="setup-admin-name"
                          type="text"
                          required
                          value={adminSetupName}
                          onChange={(e) => setAdminSetupName(e.target.value)}
                          className="w-full px-3.5 py-2.5 text-sm bg-slate-50/50 focus:bg-white border border-slate-300 rounded-xl text-slate-900 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-800/15 focus:border-blue-800"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="setup-admin-email"
                          className="block text-sm font-medium text-slate-700 mb-1.5"
                        >
                          Admin Email
                        </label>
                        <input
                          id="setup-admin-email"
                          type="email"
                          required
                          value={adminSetupEmail}
                          onChange={(e) => setAdminSetupEmail(e.target.value)}
                          className="w-full px-3.5 py-2.5 text-sm bg-slate-50/50 focus:bg-white border border-slate-300 rounded-xl text-slate-900 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-800/15 focus:border-blue-800"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="setup-admin-password"
                          className="block text-sm font-medium text-slate-700 mb-1.5"
                        >
                          Create Admin Password
                        </label>
                        <input
                          id="setup-admin-password"
                          type="password"
                          required
                          minLength={8}
                          autoComplete="new-password"
                          placeholder="Minimum 8 characters"
                          value={adminSetupPassword}
                          onChange={(e) => setAdminSetupPassword(e.target.value)}
                          className="w-full px-3.5 py-2.5 text-sm bg-slate-50/50 focus:bg-white border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-800/15 focus:border-blue-800"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-blue-800 hover:bg-blue-900 active:scale-[0.99] disabled:opacity-60 rounded-xl shadow-xs transition-all duration-150 cursor-pointer"
                      >
                        {isSubmitting ? 'Initializing...' : 'Claim Admin Access & Enter Console'}
                      </button>
                    </form>
                  </div>
                ) : forgotView === 'admin-help' ? (
                  <div>
                    <button
                      type="button"
                      onClick={() => setForgotView(null)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 mb-4 transition-colors cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Back to Admin Sign In</span>
                    </button>

                    <h1 className="text-2xl sm:text-[2rem] font-bold tracking-tight text-slate-900 mb-2">
                      Admin Password Recovery
                    </h1>
                    <p className="text-sm text-slate-600 mb-5 leading-relaxed">
                      For portal security, Grievance Officer credentials cannot be reset directly from an unauthenticated browser session.
                    </p>

                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-700 space-y-2 leading-relaxed">
                      <p>
                        To restore or rotate administrator access, set <code className="font-mono text-xs bg-white px-1.5 py-0.5 rounded border border-slate-200">ADMIN_PASSWORD</code> in your server <code className="font-mono text-xs bg-white px-1.5 py-0.5 rounded border border-slate-200">.env</code> file (or environment Secrets) and restart the server.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div>
                    <h1 className="text-2xl sm:text-[2rem] font-bold tracking-tight text-slate-900 mb-2">
                      Administrator Console Sign In
                    </h1>
                    <p className="text-sm text-slate-600 mb-7 leading-relaxed">
                      Sign in with the configured Grievance Officer credentials to review campus complaints and issue official remarks.
                    </p>

                    <form onSubmit={handleLoginSubmit} className="space-y-4">
                      <div>
                        <label
                          htmlFor="admin-email"
                          className="block text-sm font-medium text-slate-700 mb-1.5"
                        >
                          Admin Email
                        </label>
                        <input
                          id="admin-email"
                          type="email"
                          required
                          autoComplete="email"
                          placeholder={adminEmailDefault}
                          value={identifier}
                          onChange={(e) => setIdentifier(e.target.value)}
                          className="w-full px-3.5 py-2.5 text-sm bg-slate-50/50 focus:bg-white border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-800/15 focus:border-blue-800"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label
                            htmlFor="admin-password"
                            className="block text-sm font-medium text-slate-700"
                          >
                            Password
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              setErrorMsg(null);
                              setForgotView('admin-help');
                            }}
                            className="text-xs font-semibold text-blue-800 hover:underline cursor-pointer"
                          >
                            Forgot password?
                          </button>
                        </div>
                        <input
                          id="admin-password"
                          type="password"
                          required
                          autoComplete="current-password"
                          placeholder="Enter administrator password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="w-full px-3.5 py-2.5 text-sm bg-slate-50/50 focus:bg-white border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-800/15 focus:border-blue-800"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-blue-800 hover:bg-blue-900 active:scale-[0.99] disabled:opacity-60 rounded-xl shadow-xs transition-all duration-150 cursor-pointer"
                      >
                        {isSubmitting ? 'Verifying...' : 'Sign In to Admin Console'}
                      </button>
                    </form>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="pt-6 mt-8 border-t border-slate-200 flex items-center justify-end text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
              <span>Role-Verified Access</span>
            </span>
          </div>
        </section>
      </div>
    </main>
  );
}
