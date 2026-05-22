import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { useNavigate, Link } from "react-router-dom";
import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { authAPI } from "@/services/auth";
import { toast } from "sonner";
import { useTranslation } from 'react-i18next';
import { BrandLogo } from "@/components/BrandLogo";

export default function Login() {
  const { t } = useTranslation(['auth', 'common']);
  const navigate = useNavigate();
  const { login, googleLogin, isLoading, error } = useAuth();
  const allowedGoogleMessageOrigins = new Set([
    window.location.origin,
    'https://www.amicusclaims.ai',
    'https://amicusclaims.ai',
  ]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [googleLoading, setGoogleLoading] = useState(false);

  const isMobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);

  const handleGoogleLogin = async () => {
    let handleMessage: ((event: MessageEvent) => Promise<void>) | null = null;
    try {
      setGoogleLoading(true);
      const { data } = await authAPI.googleConnect();

      if (isMobile) {
        sessionStorage.setItem('google_auth_redirect', 'login');
        window.location.href = data.authorization_url;
        return;
      }

      handleMessage = async (event: MessageEvent) => {
        if (!allowedGoogleMessageOrigins.has(event.origin)) return;
        if (event.data?.type !== 'google-auth-success') return;
        window.removeEventListener('message', handleMessage as EventListener);
        try {
          await googleLogin(event.data.code);
          toast.success('Signed in with Google!');
          const storedUser = localStorage.getItem('user');
          const userData = storedUser ? JSON.parse(storedUser) : null;
          if (userData?.role === 'medical_reviewer') {
            navigate('/reviewer');
          } else if (userData?.is_expert) {
            navigate('/expert');
          } else {
            navigate('/dashboard');
          }
        } catch {
          toast.error('Google sign-in failed. Please try again.');
        }
      };
      window.addEventListener('message', handleMessage as EventListener);

      const popup = window.open(
        data.authorization_url,
        'google-login',
        'width=500,height=620,left=400,top=100'
      );
      if (!popup) {
        window.removeEventListener('message', handleMessage as EventListener);
        toast.error('Please allow popups for this site');
        return;
      }
    } catch {
      if (handleMessage) {
        window.removeEventListener('message', handleMessage as EventListener);
      }
      toast.error('Could not start Google sign-in');
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error("Please enter email and password");
      return;
    }
    try {
      await login(email, password);
      toast.success("Login successful!");
      const storedUser = localStorage.getItem('user');
      const userData = storedUser ? JSON.parse(storedUser) : null;
      if (userData?.role === 'medical_reviewer') {
        navigate("/reviewer");
      } else if (userData?.is_expert) {
        navigate("/expert");
      } else {
        navigate("/dashboard");
      }
    } catch (err: any) {
      toast.error(error || "Login failed");
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-white">
      {/* ── Left brand panel ── */}
      <div className="hidden lg:flex w-[44%] flex-shrink-0 flex-col justify-between bg-[#0B1F17] p-12 relative overflow-hidden">
        {/* dot-grid texture */}
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '24px 24px' }}
        />

        {/* Logo */}
        <div className="relative">
          <BrandLogo size="lg" inverted />
        </div>

        {/* Case preview cards */}
        <div className="relative space-y-3">
          <div className="bg-white/[0.06] border border-white/10 rounded-2xl p-5">
            <div className="flex justify-between items-start mb-3">
              <div>
                <p className="text-[11px] font-700 text-white/45 uppercase tracking-widest mb-1">STAR HEALTH · HEALTH</p>
                <p className="text-xl font-semibold text-white tracking-tight">₹2,50,000</p>
              </div>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide bg-[#E8F1EB] text-[#1B6B47] border border-[#C8DDD0]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#1B6B47]" />
                Resolved
              </span>
            </div>
            <div className="h-1 bg-white/10 rounded-full overflow-hidden">
              <div className="h-full w-full bg-[#3BAA73] rounded-full" />
            </div>
            <p className="text-[11px] text-[#3BAA73] font-semibold mt-2">Approved · Resolved in 19 days</p>
          </div>

          <div className="bg-white/[0.06] border border-white/10 rounded-2xl p-5">
            <div className="flex justify-between items-start mb-3">
              <div>
                <p className="text-[11px] font-700 text-white/45 uppercase tracking-widest mb-1">HDFC ERGO · MOTOR</p>
                <p className="text-xl font-semibold text-white tracking-tight">₹84,000</p>
              </div>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide bg-[#FFFBEB] text-[#D97706] border border-[#FDE68A]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#D97706]" />
                In Review
              </span>
            </div>
            <div className="h-1 bg-white/10 rounded-full overflow-hidden">
              <div className="h-full w-2/5 bg-[#F59E0B] rounded-full" />
            </div>
            <p className="text-[11px] text-[#F59E0B] font-semibold mt-2">In review · Day 7 of ~30</p>
          </div>

          <h2 className="text-[28px] font-semibold text-white tracking-[-0.04em] leading-tight mt-7 mb-2">
            Your claim.<br />
            <span className="text-[#3BAA73]">Your fight.</span>
          </h2>
          <p className="text-sm text-white/50 leading-relaxed">India's most effective insurance grievance platform.</p>
        </div>

        {/* Stats */}
        <div className="relative flex gap-7">
          {[['10K+', 'Claims'], ['₹50Cr', 'Recovered'], ['4.8★', 'Rating']].map(([v, l]) => (
            <div key={l}>
              <div className="text-lg font-semibold text-[#3BAA73]">{v}</div>
              <div className="text-[11px] text-white/40 font-medium">{l}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Right form panel ── */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12 bg-white">
        <div className="w-full max-w-[380px]">

          {/* Mobile logo */}
          <div className="mb-8 lg:hidden">
            <BrandLogo size="md" />
          </div>

          {/* Tab switcher */}
          <div className="flex bg-[#F4F4F5] border border-[#E4E4E7] rounded-[10px] p-[3px] mb-7">
            <span className="flex-1 py-2 text-sm font-bold text-center rounded-[6px] bg-white text-[#09090B] shadow-[0_1px_4px_rgba(0,0,0,0.08)]">
              Sign In
            </span>
            <Link
              to="/signup"
              className="flex-1 py-2 text-sm font-bold text-center rounded-[6px] text-[#71717A] hover:text-[#09090B] transition-all duration-150"
            >
              Sign Up
            </Link>
          </div>

          <h2 className="text-2xl font-semibold tracking-tight text-[#09090B] mb-1">Welcome back</h2>
          <p className="text-sm text-[#71717A] mb-6">{t('auth:login.subtitle')}</p>

          {/* Google */}
          <button
            onClick={handleGoogleLogin}
            disabled={isLoading || googleLoading}
            className="w-full flex items-center justify-center gap-2.5 py-3 px-4 bg-white border-[1.5px] border-[#E4E4E7] rounded-[10px] text-sm font-semibold text-[#09090B] shadow-[0_1px_3px_rgba(0,0,0,0.05)] hover:border-[#D4D4D8] transition-colors mb-4 disabled:opacity-50"
          >
            <svg width="17" height="17" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
            Continue with Google
          </button>

          <div className="flex items-center gap-3 mb-4">
            <div className="flex-1 h-px bg-[#E4E4E7]" />
            <span className="text-[11px] text-[#A1A1AA]">or with email</span>
            <div className="flex-1 h-px bg-[#E4E4E7]" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <Label htmlFor="email" className="text-xs font-semibold text-[#71717A] mb-1.5 block">
                {t('auth:login.email_label')}
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="you@gmail.com"
                className="h-11 bg-[#FAFAFA] border-[#E4E4E7] focus:border-[#3BAA73] focus:ring-0 text-[14px]"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isLoading}
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-1.5">
                <Label htmlFor="password" className="text-xs font-semibold text-[#71717A]">
                  {t('auth:login.password_label')}
                </Label>
                <Link to="/forgot-password" className="text-xs text-[#3BAA73] font-semibold hover:underline">
                  {t('auth:login.forgot_password')}
                </Link>
              </div>
              <PasswordInput
                id="password"
                placeholder="••••••••"
                className="h-11 bg-[#FAFAFA] border-[#E4E4E7] focus:border-[#3BAA73] focus:ring-0 text-[14px]"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isLoading}
              />
            </div>

            {error && <p className="text-xs text-destructive">{error}</p>}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 bg-[#1B6B47] hover:bg-[#155c3c] text-white text-sm font-bold rounded-[10px] tracking-tight transition-colors disabled:opacity-50 mt-1"
            >
              {isLoading ? 'Signing in…' : 'Sign in →'}
            </button>
          </form>

          <p className="text-center text-sm text-[#71717A] mt-6">
            Don't have an account?{' '}
            <Link to="/signup" className="text-[#3BAA73] font-semibold hover:underline">
              Sign up
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
