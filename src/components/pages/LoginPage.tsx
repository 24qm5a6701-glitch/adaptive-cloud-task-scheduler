import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useScheduler } from '../../context/SchedulerContext';
import {
  Mail,
  Lock,
  Check,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  User,
  X
} from 'lucide-react';

export const LoginPage: React.FC = () => {
  const { signIn, register } = useAuth();
  const { setActiveTab } = useScheduler();

  // Mode: 'login' | 'register'
  const [viewMode, setViewMode] = useState<'login' | 'register'>('login');

  // Login form state - Start EMPTY to display exact placeholders normally
  const [emailOrUser, setEmailOrUser] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  // Register form state
  const [regUsername, setRegUsername] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regRole, setRegRole] = useState<'ADMIN' | 'RESEARCHER'>('ADMIN');

  // Status & modal states
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isForgotModalOpen, setIsForgotModalOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSent, setForgotSent] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const identifier = emailOrUser.trim();
    if (!identifier || !password.trim()) {
      setError('Please enter both your Email ID and Password.');
      return;
    }

    // STRICT REQUIREMENT: DONT GIVE LOGIN OPTION FOR APPUSER
    if (identifier.toLowerCase() === 'appuser' || identifier.toLowerCase() === 'client@imageproc.ai') {
      setError('App users cannot log in directly. External applications are provisioned inside the dashboard. Please sign in as an Admin or Researcher.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await signIn({
        username: identifier,
        password: password.trim(),
      });
      if (!res.success) {
        setError(res.error || 'Invalid credentials. You can use the quick fill options below.');
      } else {
        setActiveTab('dashboard');
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!regUsername.trim() || !regEmail.trim() || !regPassword.trim()) {
      setError('All fields are required to register.');
      return;
    }
    if (regUsername.trim().toLowerCase() === 'appuser') {
      setError('Username "appuser" is reserved. Please choose an operator username.');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await register({
        username: regUsername.trim(),
        email: regEmail.trim(),
        password: regPassword,
      });
      if (!res.success) {
        setError(res.error || 'Registration failed');
      } else {
        setSuccessMsg('Account registered successfully! Redirecting to dashboard...');
        setTimeout(() => {
          setActiveTab('dashboard');
        }, 600);
      }
    } catch (err: any) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  // Quick fill operators (ONLY Admin and Researcher - NO APPUSER)
  const setQuickFill = (role: 'admin' | 'researcher') => {
    if (role === 'admin') {
      setEmailOrUser('admin@adaptiveai.cloud');
      setPassword('admin123');
    } else {
      setEmailOrUser('researcher@academic.edu');
      setPassword('researcher123');
    }
    setError(null);
  };

  const handleForgotPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail.trim()) return;
    setForgotSent(true);
    setTimeout(() => {
      setIsForgotModalOpen(false);
      setForgotSent(false);
      setForgotEmail('');
    }, 2500);
  };

  return (
    <div
      id="login-page-root"
      className="min-h-screen w-full flex flex-col items-center justify-center p-4 sm:p-6 relative overflow-x-hidden font-sans select-none bg-[#1b0c20]"
      style={{
        background: `
          radial-gradient(circle at 50% 28%, rgba(142, 33, 85, 0.55) 0%, rgba(68, 20, 52, 0.35) 35%, transparent 65%),
          radial-gradient(circle at 85% 82%, rgba(105, 126, 204, 0.6) 0%, rgba(66, 80, 150, 0.3) 40%, transparent 65%),
          radial-gradient(circle at 18% 75%, rgba(94, 25, 66, 0.45) 0%, transparent 50%),
          linear-gradient(135deg, #1b0c20 0%, #26112c 30%, #221b38 65%, #343e6f 100%)
        `,
      }}
    >
      {/* Subtle ambient blur background layers */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[600px] h-[550px] bg-rose-700/20 rounded-full blur-[120px]" />
        <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-indigo-500/25 rounded-full blur-[140px]" />
        <div className="absolute bottom-10 left-10 w-[400px] h-[400px] bg-purple-900/30 rounded-full blur-[130px]" />
      </div>

      {/* Main Glassmorphic Login Card */}
      <div
        className="relative z-10 w-full max-w-[390px] sm:max-w-[420px] rounded-[38px] p-7 sm:p-9 border border-white/20 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.65),inset_0_1px_1px_rgba(255,255,255,0.3)] backdrop-blur-2xl flex flex-col items-center text-white"
        style={{
          background: 'linear-gradient(180deg, rgba(255, 255, 255, 0.14) 0%, rgba(255, 255, 255, 0.05) 100%)',
        }}
      >
        {/* User Avatar Circle Silhouette */}
        <div className="relative mb-6 sm:mb-8 mt-1">
          <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-white/[0.12] border border-white/25 flex items-center justify-center shadow-[inset_0_2px_8px_rgba(255,255,255,0.25)] backdrop-blur-md overflow-hidden">
            <svg
              className="w-16 h-16 sm:w-18 sm:h-18 text-white/55 fill-current"
              viewBox="0 0 24 24"
            >
              <circle cx="12" cy="7.5" r="4.2" />
              <path d="M12 13.5c-4.2 0-7.8 2.3-8.8 5.8-.2.8.4 1.7 1.3 1.7h15c.9 0 1.5-.9 1.3-1.7-1-3.5-4.6-5.8-8.8-5.8z" />
            </svg>
          </div>
        </div>

        {/* Feedback Alerts */}
        {error && (
          <div className="w-full mb-4 p-2.5 rounded-xl bg-rose-950/70 border border-rose-500/40 text-rose-200 text-xs flex items-center gap-2 animate-in fade-in">
            <AlertCircle className="w-4 h-4 text-rose-300 shrink-0" />
            <span className="leading-tight">{error}</span>
          </div>
        )}
        {successMsg && (
          <div className="w-full mb-4 p-2.5 rounded-xl bg-emerald-950/70 border border-emerald-500/40 text-emerald-200 text-xs flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
            <span className="leading-tight">{successMsg}</span>
          </div>
        )}

        {viewMode === 'login' ? (
          /* ========================================================
             LOGIN FORM - NORMAL INPUTS (NO WHITE BAR, EXACT PLACEHOLDERS)
             ======================================================== */
          <form onSubmit={handleLogin} className="w-full space-y-5">
            {/* EMAIL ID INPUT */}
            <div className="relative flex items-center gap-3 px-4 py-3.5 rounded-2xl bg-white/[0.08] hover:bg-white/[0.12] focus-within:bg-white/[0.14] border border-white/20 focus-within:border-white/50 transition-all backdrop-blur-md">
              <Mail className="w-5 h-5 text-white/75 shrink-0 stroke-[1.8]" />
              <input
                type="text"
                required
                value={emailOrUser}
                onChange={(e) => setEmailOrUser(e.target.value)}
                placeholder="Email ID"
                autoComplete="off"
                className="w-full bg-transparent text-white placeholder:text-white/60 text-sm sm:text-base font-light tracking-wide focus:outline-none border-none p-0 focus:ring-0"
              />
            </div>

            {/* PASSWORD INPUT */}
            <div className="relative flex items-center gap-3 px-4 py-3.5 rounded-2xl bg-white/[0.08] hover:bg-white/[0.12] focus-within:bg-white/[0.14] border border-white/20 focus-within:border-white/50 transition-all backdrop-blur-md">
              <Lock className="w-5 h-5 text-white/75 shrink-0 stroke-[1.8]" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                autoComplete="off"
                className="w-full bg-transparent text-white placeholder:text-white/60 text-sm sm:text-base font-light tracking-wide focus:outline-none border-none p-0 focus:ring-0"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-white/60 hover:text-white transition-colors cursor-pointer p-0.5"
                title={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {/* REMEMBER ME & FORGOT PASSWORD ROW */}
            <div className="flex items-center justify-between text-xs sm:text-sm pt-0.5">
              <label className="flex items-center gap-2 cursor-pointer group">
                <button
                  type="button"
                  onClick={() => setRememberMe(!rememberMe)}
                  className={`w-4 h-4 rounded-[4px] border transition-colors flex items-center justify-center ${
                    rememberMe
                      ? 'bg-white/20 border-white text-white'
                      : 'border-white/50 bg-transparent'
                  }`}
                >
                  {rememberMe && <Check className="w-3 h-3 text-white stroke-[3]" />}
                </button>
                <span className="text-white/85 group-hover:text-white transition-colors font-normal">
                  Remember me
                </span>
              </label>

              <button
                type="button"
                onClick={() => setIsForgotModalOpen(true)}
                className="text-white/75 hover:text-white italic transition-colors cursor-pointer text-xs sm:text-sm"
              >
                Forgot Password?
              </button>
            </div>

            {/* LOGIN BUTTON */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 sm:py-4 rounded-[20px] text-white font-semibold tracking-[0.22em] text-xs sm:text-sm uppercase shadow-lg shadow-black/40 border border-white/15 transition-all cursor-pointer flex items-center justify-center hover:brightness-110 active:scale-[0.99] disabled:opacity-50"
                style={{
                  background: 'linear-gradient(90deg, #441132 0%, #351c4a 38%, #4a4584 72%, #5869b8 100%)',
                }}
              >
                <span className="text-white font-bold tracking-[0.22em] drop-shadow-sm">
                  {loading ? 'AUTHENTICATING...' : 'LOGIN'}
                </span>
              </button>
            </div>
          </form>
        ) : (
          /* ========================================================
             REGISTER OPERATOR FORM - NORMAL INPUTS
             ======================================================== */
          <form onSubmit={handleRegister} className="w-full space-y-3.5">
            <div className="text-center mb-1">
              <h3 className="text-sm font-semibold tracking-wider uppercase text-white/90">
                Register Operator
              </h3>
              <p className="text-[11px] text-white/60">Dashboard operator account creation</p>
            </div>

            {/* USERNAME */}
            <div className="relative flex items-center gap-2.5 px-3.5 py-3 rounded-2xl bg-white/[0.08] hover:bg-white/[0.12] focus-within:bg-white/[0.14] border border-white/20 focus-within:border-white/50 transition-all backdrop-blur-md">
              <User className="w-4 h-4 text-white/75 shrink-0" />
              <input
                type="text"
                required
                value={regUsername}
                onChange={(e) => setRegUsername(e.target.value)}
                placeholder="Username"
                autoComplete="off"
                className="w-full bg-transparent text-white placeholder:text-white/60 text-xs sm:text-sm font-light focus:outline-none border-none p-0 focus:ring-0"
              />
            </div>

            {/* EMAIL */}
            <div className="relative flex items-center gap-2.5 px-3.5 py-3 rounded-2xl bg-white/[0.08] hover:bg-white/[0.12] focus-within:bg-white/[0.14] border border-white/20 focus-within:border-white/50 transition-all backdrop-blur-md">
              <Mail className="w-4 h-4 text-white/75 shrink-0" />
              <input
                type="email"
                required
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                placeholder="Email ID"
                autoComplete="off"
                className="w-full bg-transparent text-white placeholder:text-white/60 text-xs sm:text-sm font-light focus:outline-none border-none p-0 focus:ring-0"
              />
            </div>

            {/* ROLE - ONLY ADMIN & RESEARCHER (NO APPUSER) */}
            <div className="relative flex items-center gap-2.5 px-3.5 py-3 rounded-2xl bg-white/[0.08] hover:bg-white/[0.12] focus-within:bg-white/[0.14] border border-white/20 focus-within:border-white/50 transition-all backdrop-blur-md">
              <ShieldCheck className="w-4 h-4 text-white/75 shrink-0" />
              <select
                value={regRole}
                onChange={(e) => setRegRole(e.target.value as any)}
                className="w-full bg-transparent text-white text-xs sm:text-sm font-light focus:outline-none border-none p-0 focus:ring-0 cursor-pointer [&>option]:text-slate-900 [&>option]:bg-white"
              >
                <option value="ADMIN">Cluster Administrator</option>
                <option value="RESEARCHER">Researcher & Workload Operator</option>
              </select>
            </div>

            {/* PASSWORD */}
            <div className="relative flex items-center gap-2.5 px-3.5 py-3 rounded-2xl bg-white/[0.08] hover:bg-white/[0.12] focus-within:bg-white/[0.14] border border-white/20 focus-within:border-white/50 transition-all backdrop-blur-md">
              <Lock className="w-4 h-4 text-white/75 shrink-0" />
              <input
                type="password"
                required
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                placeholder="Password"
                autoComplete="off"
                className="w-full bg-transparent text-white placeholder:text-white/60 text-xs sm:text-sm font-light focus:outline-none border-none p-0 focus:ring-0"
              />
            </div>

            {/* CONFIRM PASSWORD */}
            <div className="relative flex items-center gap-2.5 px-3.5 py-3 rounded-2xl bg-white/[0.08] hover:bg-white/[0.12] focus-within:bg-white/[0.14] border border-white/20 focus-within:border-white/50 transition-all backdrop-blur-md">
              <Lock className="w-4 h-4 text-white/75 shrink-0" />
              <input
                type="password"
                required
                value={regConfirmPassword}
                onChange={(e) => setRegConfirmPassword(e.target.value)}
                placeholder="Confirm Password"
                autoComplete="off"
                className="w-full bg-transparent text-white placeholder:text-white/60 text-xs sm:text-sm font-light focus:outline-none border-none p-0 focus:ring-0"
              />
            </div>

            {/* CREATE ACCOUNT BUTTON */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-[20px] text-white font-semibold tracking-[0.18em] text-xs uppercase shadow-lg shadow-black/40 border border-white/15 transition-all cursor-pointer flex items-center justify-center hover:brightness-110 active:scale-[0.99] disabled:opacity-50"
                style={{
                  background: 'linear-gradient(90deg, #441132 0%, #351c4a 38%, #4a4584 72%, #5869b8 100%)',
                }}
              >
                <span className="text-white font-bold tracking-[0.18em]">
                  {loading ? 'CREATING...' : 'CREATE ACCOUNT & ACCESS'}
                </span>
              </button>
            </div>
          </form>
        )}

        {/* Mode Toggle Link */}
        <div className="mt-5 text-center text-xs text-white/70">
          {viewMode === 'login' ? (
            <button
              type="button"
              onClick={() => {
                setViewMode('register');
                setError(null);
                setSuccessMsg(null);
              }}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Don't have an operator account?{' '}
              <span className="underline text-indigo-200 font-medium">Register here</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setViewMode('login');
                setError(null);
                setSuccessMsg(null);
              }}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Already registered?{' '}
              <span className="underline text-indigo-200 font-medium">Return to Login</span>
            </button>
          )}
        </div>
      </div>

      {/* QUICK OPERATOR LOGIN CHIPS (STRICTLY ADMIN & RESEARCHER - NO APPUSER) */}
      <div className="relative z-10 mt-6 flex flex-col items-center gap-2">
        <div className="flex items-center gap-1.5 text-xs text-white/60 font-mono">
          <Sparkles className="w-3.5 h-3.5 text-amber-300" />
          <span>Quick Operator Sign-in:</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setQuickFill('admin')}
            className="px-3.5 py-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.18] border border-white/20 text-white/90 text-xs font-mono transition-all backdrop-blur-md cursor-pointer flex items-center gap-1.5 shadow-xs"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-indigo-300" />
            <span>Admin</span>
            <span className="text-[10px] text-white/50">(admin123)</span>
          </button>

          <button
            type="button"
            onClick={() => setQuickFill('researcher')}
            className="px-3.5 py-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.18] border border-white/20 text-white/90 text-xs font-mono transition-all backdrop-blur-md cursor-pointer flex items-center gap-1.5 shadow-xs"
          >
            <User className="w-3.5 h-3.5 text-sky-300" />
            <span>Researcher</span>
            <span className="text-[10px] text-white/50">(researcher123)</span>
          </button>
        </div>

        <p className="text-[11px] text-white/45 font-mono text-center max-w-sm mt-1">
          Unified Datacenter Orchestrator • External applications are managed via API keys inside the dashboard
        </p>
      </div>

      {/* Forgot Password Modal */}
      {isForgotModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div
            className="relative w-full max-w-sm rounded-3xl p-6 border border-white/20 shadow-2xl backdrop-blur-2xl text-white"
            style={{
              background: 'linear-gradient(180deg, rgba(45, 20, 40, 0.95) 0%, rgba(30, 25, 55, 0.95) 100%)',
            }}
          >
            <button
              type="button"
              onClick={() => setIsForgotModalOpen(false)}
              className="absolute top-4 right-4 text-white/60 hover:text-white p-1 rounded-full cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-base font-semibold text-white mb-1">Reset Password</h3>
            <p className="text-xs text-white/70 mb-4">
              Enter your operator Email ID to receive a password recovery link.
            </p>

            {forgotSent ? (
              <div className="p-3 rounded-xl bg-emerald-950/70 border border-emerald-500/40 text-emerald-200 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
                <span>Recovery instructions sent to your email.</span>
              </div>
            ) : (
              <form onSubmit={handleForgotPassword} className="space-y-4">
                <div className="relative flex items-center gap-3 px-4 py-3 rounded-2xl bg-white/[0.08] border border-white/20 focus-within:border-white/50 transition-all">
                  <Mail className="w-4 h-4 text-white/75 shrink-0" />
                  <input
                    type="email"
                    required
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="Email ID"
                    className="w-full bg-transparent text-white placeholder:text-white/60 text-xs font-light focus:outline-none border-none p-0 focus:ring-0"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-3 rounded-xl text-white font-semibold text-xs tracking-wider uppercase transition-all shadow-md cursor-pointer hover:brightness-110"
                  style={{
                    background: 'linear-gradient(90deg, #441132 0%, #351c4a 50%, #4a4584 100%)',
                  }}
                >
                  Send Recovery Link
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
