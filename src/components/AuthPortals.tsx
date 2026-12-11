import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Lock,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { api, setStoredToken } from '../lib/api';
import { DEPARTMENTS, SEMESTERS, type AuthUser } from '../types/cms';

export type AuthViewMode = 'student-login' | 'student-register' | 'admin-login';

interface AuthPortalsProps {
  mode: AuthViewMode;
  onChangeMode: (mode: AuthViewMode) => void;
  onBackHome: () => void;
  onAuthenticated: (user: AuthUser) => void;
}

export function AuthPortals({
  mode,
  onChangeMode,
  onBackHome,
  onAuthenticated,
}: AuthPortalsProps) {
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [loading, setLoading] = useState(false);

  // Student login state
  const [stuEmail, setStuEmail] = useState('');
  const [stuPassword, setStuPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showStuPassword, setShowStuPassword] = useState(false);

  // Student registration state
  const [regName, setRegName] = useState('');
  const [regStudentId, setRegStudentId] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regDepartment, setRegDepartment] = useState<string>(DEPARTMENTS[0]);
  const [regSemester, setRegSemester] = useState<string>(SEMESTERS[0]);
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');

  // Admin login + first-time setup state
  const [hasAdmin, setHasAdmin] = useState<boolean | null>(null);
  const [admEmail, setAdmEmail] = useState('');
  const [admPassword, setAdmPassword] = useState('');
  const [showAdmPassword, setShowAdmPassword] = useState(false);

  const [setupName, setSetupName] = useState('');
  const [setupEmail, setSetupEmail] = useState('');
  const [setupPassword, setSetupPassword] = useState('');
  const [setupConfirm, setSetupConfirm] = useState('');

  // Forgot password modal state
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotRole, setForgotRole] = useState<'student' | 'admin'>('student');
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetStep, setResetStep] = useState<'request' | 'verify'>('request');
  const [resetCode, setResetCode] = useState('');
  const [resetNewPass, setResetNewPass] = useState('');
  const [resetConfirmPass, setResetConfirmPass] = useState('');
  const [forgotStatus, setForgotStatus] = useState('');
  const [forgotError, setForgotError] = useState('');

  useEffect(() => {
    setError('');
    setInfoMsg('');
    if (mode === 'admin-login') {
      api
        .getAdminSetupStatus()
        .then((res) => setHasAdmin(res.hasAdmin))
        .catch(() => setHasAdmin(true));
    }
  }, [mode]);

  async function handleStudentLogin(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.loginStudent({
        email: stuEmail.trim(),
        password: stuPassword,
        rememberMe,
      });
      setStoredToken(res.token, rememberMe);
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  }

  async function handleStudentRegister(e: FormEvent) {
    e.preventDefault();
    setError('');
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(regEmail.trim())) {
      setError('Please enter a valid university email address.');
      return;
    }
    if (regPassword.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (regPassword !== regConfirm) {
      setError('Password and confirm password do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.registerStudent({
        fullName: regName.trim(),
        studentId: regStudentId.trim(),
        email: regEmail.trim(),
        department: regDepartment,
        semester: regSemester,
        phone: regPhone.trim(),
        password: regPassword,
        confirmPassword: regConfirm,
      });
      setStoredToken(res.token, true);
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setLoading(false);
    }
  }

  async function handleAdminLogin(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.loginAdmin({
        email: admEmail.trim(),
        password: admPassword,
      });
      setStoredToken(res.token, false);
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Administrator login failed.');
    } finally {
      setLoading(false);
    }
  }

  async function handleFirstAdminSetup(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (setupPassword.length < 8) {
      setError('Administrator password must be at least 8 characters.');
      return;
    }
    if (setupPassword !== setupConfirm) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.setupFirstAdmin({
        fullName: setupName.trim(),
        email: setupEmail.trim(),
        password: setupPassword,
        confirmPassword: setupConfirm,
      });
      setStoredToken(res.token, false);
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create initial administrator.');
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotRequest(e: FormEvent) {
    e.preventDefault();
    setForgotError('');
    setForgotStatus('');
    try {
      const res = await api.forgotPassword({
        email: forgotEmail.trim(),
        role: forgotRole,
      });
      setForgotStatus(res.message);
      setResetStep('verify');
    } catch (err) {
      setForgotError(err instanceof Error ? err.message : 'Could not request password reset.');
    }
  }

  async function handleResetSubmit(e: FormEvent) {
    e.preventDefault();
    setForgotError('');
    setForgotStatus('');
    try {
      const res = await api.resetPassword({
        email: forgotEmail.trim(),
        role: forgotRole,
        code: resetCode.trim(),
        newPassword: resetNewPass,
        confirmPassword: resetConfirmPass,
      });
      setForgotOpen(false);
      setInfoMsg(res.message);
      setResetStep('request');
      setResetCode('');
      setResetNewPass('');
      setResetConfirmPass('');
    } catch (err) {
      setForgotError(err instanceof Error ? err.message : 'Reset failed.');
    }
  }

  const isAdminMode = mode === 'admin-login';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-6 py-4">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Home
          </button>

          <span className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            University CMS
          </span>

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => onChangeMode('student-login')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'student-login'
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Student Login
            </button>
            <button
              type="button"
              onClick={() => onChangeMode('student-register')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'student-register'
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Register
            </button>
            <button
              type="button"
              onClick={() => onChangeMode('admin-login')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'admin-login'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Admin Portal
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 items-center justify-center px-6 py-12">
        <div className="grid w-full grid-cols-1 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:grid-cols-12">
          {/* Left Context Panel */}
          <div
            className={`flex flex-col justify-between p-8 lg:col-span-5 lg:p-10 ${
              isAdminMode ? 'bg-slate-900 text-white' : 'bg-blue-700 text-white'
            }`}
          >
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-100">
                {isAdminMode ? (
                  <>
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    Authorized Personnel Only
                  </>
                ) : (
                  <>
                    <GraduationCap className="h-4 w-4" aria-hidden="true" />
                    Student Services Portal
                  </>
                )}
              </div>

              <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
                {mode === 'student-login' && 'Student Portal Sign In'}
                {mode === 'student-register' && 'Student Account Registration'}
                {mode === 'admin-login' &&
                  (hasAdmin === false
                    ? 'Initialize First Administrator'
                    : 'Administrator Portal Sign In')}
              </h1>

              <p className="mt-3 text-sm leading-relaxed text-blue-100">
                {mode === 'student-login' &&
                  'Log in with your registered university email and password to submit new campus complaints, upload evidence, and track status updates.'}
                {mode === 'student-register' &&
                  'Create your verified student profile once using your Student ID and university email. Your credentials are encrypted and never stored in plain text.'}
                {mode === 'admin-login' &&
                  (hasAdmin === false
                    ? 'No administrator account has been configured yet. Create the primary Campus Administrator account to unlock complaint management and reporting.'
                    : 'Restricted to authorized university administrators. Students cannot access administrative tools or promote their accounts.')}
              </p>
            </div>

            <div className="mt-10 space-y-3 border-t border-white/15 pt-6 text-xs text-blue-100">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Encrypted scrypt password hashing</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Role-enforced access control on every endpoint</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Instant tracking notifications & audit logs</span>
              </div>
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="p-8 lg:col-span-7 lg:p-10">
            {error && (
              <div
                role="alert"
                className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
              >
                {error}
              </div>
            )}

            {infoMsg && (
              <div
                role="status"
                className="mb-6 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
              >
                {infoMsg}
              </div>
            )}

            {mode === 'student-login' && (
              <form onSubmit={handleStudentLogin} className="space-y-5">
                <div>
                  <label htmlFor="stu-email" className="block text-sm font-medium text-slate-700">
                    University Email Address
                  </label>
                  <input
                    id="stu-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={stuEmail}
                    onChange={(e) => setStuEmail(e.target.value)}
                    placeholder="student@university.edu"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                  />
                </div>

                <div>
                  <label htmlFor="stu-password" className="block text-sm font-medium text-slate-700">
                    Password
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      id="stu-password"
                      type={showStuPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={stuPassword}
                      onChange={(e) => setStuPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 pr-10 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShowStuPassword((v) => !v)}
                      aria-label={showStuPassword ? 'Hide password' : 'Show password'}
                      className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showStuPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <label className="inline-flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-700"
                    />
                    Remember me
                  </label>

                  <button
                    type="button"
                    onClick={() => {
                      setForgotRole('student');
                      setForgotEmail(stuEmail);
                      setForgotStatus('');
                      setForgotError('');
                      setResetStep('request');
                      setForgotOpen(true);
                    }}
                    className="text-sm font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {loading ? 'Signing in...' : 'Log In to Student Portal'}
                </button>

                <p className="text-center text-sm text-slate-600">
                  New to the university portal?{' '}
                  <button
                    type="button"
                    onClick={() => onChangeMode('student-register')}
                    className="font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
                  >
                    Register Student Account
                  </button>
                </p>
              </form>
            )}

            {mode === 'student-register' && (
              <form onSubmit={handleStudentRegister} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="reg-name" className="block text-sm font-medium text-slate-700">
                      Full Name
                    </label>
                    <input
                      id="reg-name"
                      type="text"
                      required
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="Ayesha Khan"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                    />
                  </div>

                  <div>
                    <label htmlFor="reg-sid" className="block text-sm font-medium text-slate-700">
                      Student ID / Reg. Number
                    </label>
                    <input
                      id="reg-sid"
                      type="text"
                      required
                      value={regStudentId}
                      onChange={(e) => setRegStudentId(e.target.value)}
                      placeholder="BSCS-2024-104"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="reg-email" className="block text-sm font-medium text-slate-700">
                      University Email Address
                    </label>
                    <input
                      id="reg-email"
                      type="email"
                      required
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="ayesha.khan@university.edu"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                    />
                  </div>

                  <div>
                    <label htmlFor="reg-phone" className="block text-sm font-medium text-slate-700">
                      Phone Number
                    </label>
                    <input
                      id="reg-phone"
                      type="tel"
                      required
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      placeholder="+1 555 234 5678"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="reg-dept" className="block text-sm font-medium text-slate-700">
                      Department
                    </label>
                    <select
                      id="reg-dept"
                      value={regDepartment}
                      onChange={(e) => setRegDepartment(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                    >
                      {DEPARTMENTS.map((dept) => (
                        <option key={dept} value={dept}>
                          {dept}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="reg-sem" className="block text-sm font-medium text-slate-700">
                      Semester
                    </label>
                    <select
                      id="reg-sem"
                      value={regSemester}
                      onChange={(e) => setRegSemester(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                    >
                      {SEMESTERS.map((sem) => (
                        <option key={sem} value={sem}>
                          {sem}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="reg-pass" className="block text-sm font-medium text-slate-700">
                      Create Password
                    </label>
                    <input
                      id="reg-pass"
                      type="password"
                      required
                      minLength={8}
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="Minimum 8 characters"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                    />
                  </div>

                  <div>
                    <label htmlFor="reg-confirm" className="block text-sm font-medium text-slate-700">
                      Confirm Password
                    </label>
                    <input
                      id="reg-confirm"
                      type="password"
                      required
                      minLength={8}
                      value={regConfirm}
                      onChange={(e) => setRegConfirm(e.target.value)}
                      placeholder="Re-enter password"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <UserPlus className="h-4 w-4" aria-hidden="true" />
                  {loading ? 'Creating Account...' : 'Complete Student Registration'}
                </button>

                <p className="text-center text-sm text-slate-600">
                  Already registered?{' '}
                  <button
                    type="button"
                    onClick={() => onChangeMode('student-login')}
                    className="font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
                  >
                    Sign In
                  </button>
                </p>
              </form>
            )}

            {mode === 'admin-login' && hasAdmin === false && (
              <form onSubmit={handleFirstAdminSetup} className="space-y-4">
                <div className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-xs leading-relaxed text-blue-900">
                  First-time initialization: Once this administrator account is created, this setup form permanently locks and public admin registration is disabled.
                </div>

                <div>
                  <label htmlFor="setup-name" className="block text-sm font-medium text-slate-700">
                    Administrator Full Name
                  </label>
                  <input
                    id="setup-name"
                    type="text"
                    required
                    value={setupName}
                    onChange={(e) => setSetupName(e.target.value)}
                    placeholder="Dr. Tariq Mahmood"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                  />
                </div>

                <div>
                  <label htmlFor="setup-email" className="block text-sm font-medium text-slate-700">
                    Administrator Email
                  </label>
                  <input
                    id="setup-email"
                    type="email"
                    required
                    value={setupEmail}
                    onChange={(e) => setSetupEmail(e.target.value)}
                    placeholder="admin@university.edu"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="setup-pass" className="block text-sm font-medium text-slate-700">
                      Password
                    </label>
                    <input
                      id="setup-pass"
                      type="password"
                      required
                      minLength={8}
                      value={setupPassword}
                      onChange={(e) => setSetupPassword(e.target.value)}
                      placeholder="Min 8 characters"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                    />
                  </div>
                  <div>
                    <label htmlFor="setup-confirm" className="block text-sm font-medium text-slate-700">
                      Confirm Password
                    </label>
                    <input
                      id="setup-confirm"
                      type="password"
                      required
                      minLength={8}
                      value={setupConfirm}
                      onChange={(e) => setSetupConfirm(e.target.value)}
                      placeholder="Confirm password"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  {loading ? 'Creating Administrator...' : 'Create Primary Administrator & Enter Portal'}
                </button>
              </form>
            )}

            {mode === 'admin-login' && hasAdmin !== false && (
              <form onSubmit={handleAdminLogin} className="space-y-5">
                <div>
                  <label htmlFor="adm-email" className="block text-sm font-medium text-slate-700">
                    Administrator Email
                  </label>
                  <input
                    id="adm-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={admEmail}
                    onChange={(e) => setAdmEmail(e.target.value)}
                    placeholder="admin@university.edu"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15"
                  />
                </div>

                <div>
                  <label htmlFor="adm-pass" className="block text-sm font-medium text-slate-700">
                    Password
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      id="adm-pass"
                      type={showAdmPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={admPassword}
                      onChange={(e) => setAdmPassword(e.target.value)}
                      placeholder="Enter administrator password"
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 pr-10 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15"
                    />
                    <button
                      type="button"
                      onClick={() => setShowAdmPassword((v) => !v)}
                      aria-label={showAdmPassword ? 'Hide password' : 'Show password'}
                      className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showAdmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setForgotRole('admin');
                      setForgotEmail(admEmail);
                      setForgotStatus('');
                      setForgotError('');
                      setResetStep('request');
                      setForgotOpen(true);
                    }}
                    className="text-sm font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <Lock className="h-4 w-4" aria-hidden="true" />
                  {loading ? 'Verifying Credentials...' : 'Log In to Admin Portal'}
                </button>
              </form>
            )}
          </div>
        </div>
      </main>

      {/* Forgot Password Modal */}
      {forgotOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound className="h-5 w-5 text-blue-700" aria-hidden="true" />
                <h2 className="text-lg font-bold text-slate-900">
                  Reset {forgotRole === 'admin' ? 'Administrator' : 'Student'} Password
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setForgotOpen(false)}
                className="text-sm text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                Close
              </button>
            </div>

            {forgotError && (
              <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                {forgotError}
              </div>
            )}
            {forgotStatus && (
              <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-900">
                {forgotStatus}
              </div>
            )}

            {resetStep === 'request' ? (
              <form onSubmit={handleForgotRequest} className="mt-4 space-y-4">
                <div>
                  <label htmlFor="reset-email" className="block text-sm font-medium text-slate-700">
                    Registered Email Address
                  </label>
                  <input
                    id="reset-email"
                    type="email"
                    required
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="name@university.edu"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setForgotOpen(false)}
                    className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 cursor-pointer"
                  >
                    Request Reset Code
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleResetSubmit} className="mt-4 space-y-3">
                <div>
                  <label htmlFor="reset-code" className="block text-sm font-medium text-slate-700">
                    6-Digit Verification Code
                  </label>
                  <input
                    id="reset-code"
                    type="text"
                    required
                    value={resetCode}
                    onChange={(e) => setResetCode(e.target.value)}
                    placeholder="Enter 6-digit code"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-blue-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="reset-new-pass" className="block text-sm font-medium text-slate-700">
                    New Password
                  </label>
                  <input
                    id="reset-new-pass"
                    type="password"
                    required
                    minLength={8}
                    value={resetNewPass}
                    onChange={(e) => setResetNewPass(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="reset-confirm-pass" className="block text-sm font-medium text-slate-700">
                    Confirm New Password
                  </label>
                  <input
                    id="reset-confirm-pass"
                    type="password"
                    required
                    minLength={8}
                    value={resetConfirmPass}
                    onChange={(e) => setResetConfirmPass(e.target.value)}
                    placeholder="Re-enter password"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setResetStep('request')}
                    className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 cursor-pointer"
                  >
                    Update Password
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
