import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useNavigate, Link } from "react-router-dom";
import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { authAPI } from "@/services/auth";
import { toast } from "sonner";
import { useTranslation } from 'react-i18next';
import { BrandLogo } from "@/components/BrandLogo";

export default function Signup() {
  const { t } = useTranslation(['auth', 'common']);
  const navigate = useNavigate();
  const { signup, googleLogin, isLoading, error } = useAuth();
  const allowedGoogleMessageOrigins = new Set([
    window.location.origin,
    'https://www.amicusclaims.ai',
    'https://amicusclaims.ai',
  ]);
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    confirmPassword: "",
    termsAccepted: false,
  });
  const [googleLoading, setGoogleLoading] = useState(false);

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.email || !formData.password) {
      toast.error(t('auth:validation.fill_all_fields'));
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      toast.error(t('auth:validation.passwords_dont_match'));
      return;
    }
    if (formData.password.length < 8) {
      toast.error(t('auth:validation.password_min_length'));
      return;
    }
    if (!formData.termsAccepted) {
      toast.error('You must accept the Terms & Conditions to create an account.');
      return;
    }
    try {
      await signup({
        email: formData.email,
        password: formData.password,
        terms_accepted: true,
      });
      toast.success(t('auth:validation.account_created'));
      navigate("/onboarding");
    } catch (err: any) {
      toast.error(error || t('auth:validation.signup_failed'));
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-white">
      {/* ── Left brand panel ── */}
      <div className="hidden lg:flex w-[44%] flex-shrink-0 flex-col justify-between bg-[#0B1F17] p-12 relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '24px 24px' }}
        />
        <div className="relative">
          <BrandLogo size="lg" inverted />
        </div>
        <div className="relative space-y-4">
          <div className="space-y-3">
            {[
              { icon: '⚡', title: 'AI-drafted letters', desc: 'Legally-precise grievance letters in under 2 minutes.' },
              { icon: '📊', title: 'Real-time tracking', desc: 'Know exactly where your claim stands at every stage.' },
              { icon: '⚖️', title: 'Expert review', desc: 'Doctors and advocates review before anything is sent.' },
            ].map(({ icon, title, desc }) => (
              <div key={title} className="flex gap-3">
                <div className="w-8 h-8 rounded-lg bg-[#3BAA73]/20 flex items-center justify-center text-base flex-shrink-0">{icon}</div>
                <div>
                  <div className="text-sm font-semibold text-white">{title}</div>
                  <div className="text-xs text-white/50 leading-relaxed">{desc}</div>
                </div>
              </div>
            ))}
          </div>
          <div className="pt-4 border-t border-white/10">
            <h2 className="text-2xl font-semibold text-white tracking-tight leading-tight mb-2">
              Join 10,000+<br />
              <span className="text-[#3BAA73]">policyholders who fought back.</span>
            </h2>
            <p className="text-sm text-white/50 leading-relaxed">Free to start. No card needed.</p>
          </div>
        </div>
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

          <div className="mb-8 lg:hidden">
            <BrandLogo size="md" />
          </div>

          {/* Tab switcher */}
          <div className="flex bg-[#F4F4F5] border border-[#E4E4E7] rounded-[10px] p-[3px] mb-7">
            <Link
              to="/login"
              className="flex-1 py-2 text-sm font-bold text-center rounded-[6px] transition-all duration-150 text-[#71717A] hover:text-[#09090B]"
            >
              Sign In
            </Link>
            <span className="flex-1 py-2 text-sm font-bold text-center rounded-[6px] bg-white text-[#09090B] shadow-[0_1px_4px_rgba(0,0,0,0.08)]">
              Sign Up
            </span>
          </div>

          <h2 className="text-2xl font-semibold tracking-tight text-[#09090B] mb-1">Create your account</h2>
          <p className="text-sm text-[#71717A] mb-6">Start resolving your insurance dispute today</p>

          {/* Google */}
          <button
            onClick={async () => {
              let handleMessage: ((event: MessageEvent) => Promise<void>) | null = null;
              try {
                setGoogleLoading(true);
                handleMessage = async (event: MessageEvent) => {
                  if (!allowedGoogleMessageOrigins.has(event.origin)) return;
                  if (event.data?.type !== 'google-auth-success') return;
                  window.removeEventListener('message', handleMessage as EventListener);
                  try {
                    await googleLogin(event.data.code);
                    toast.success('Account created with Google!');
                    navigate('/onboarding');
                  } catch {
                    toast.error('Google sign-up failed. Please try again.');
                  }
                };
                window.addEventListener('message', handleMessage as EventListener);
                const { data } = await authAPI.googleConnect();
                const popup = window.open(data.authorization_url, 'google-signup', 'width=500,height=620,left=400,top=100');
                if (!popup) {
                  window.removeEventListener('message', handleMessage as EventListener);
                  toast.error('Please allow popups for this site');
                  return;
                }
              } catch {
                if (handleMessage) window.removeEventListener('message', handleMessage as EventListener);
                toast.error('Could not start Google sign-in');
              } finally {
                setGoogleLoading(false);
              }
            }}
            disabled={isLoading || googleLoading}
            className="w-full flex items-center justify-center gap-2.5 py-3 px-4 bg-white border-[1.5px] border-[#E4E4E7] rounded-[10px] text-sm font-semibold text-[#09090B] shadow-[0_1px_3px_rgba(0,0,0,0.05)] hover:border-[#D4D4D8] transition-colors mb-4 disabled:opacity-50"
          >
            <svg width="17" height="17" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
            {t('auth:signup.google_signup')}
          </button>

          <div className="flex items-center gap-3 mb-4">
            <div className="flex-1 h-px bg-[#E4E4E7]" />
            <span className="text-[11px] text-[#A1A1AA]">or with email</span>
            <div className="flex-1 h-px bg-[#E4E4E7]" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <Label htmlFor="email" className="text-xs font-semibold text-[#71717A] mb-1.5 block">
                {t('auth:signup.email_label')}
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="you@gmail.com"
                className="h-11 bg-[#FAFAFA] border-[#E4E4E7] focus:border-[#3BAA73] focus:ring-0 text-[14px]"
                value={formData.email}
                onChange={(e) => handleChange("email", e.target.value)}
                disabled={isLoading}
              />
            </div>

            <div>
              <Label htmlFor="password" className="text-xs font-semibold text-[#71717A] mb-1.5 block">
                {t('auth:signup.password_label')}
              </Label>
              <PasswordInput
                id="password"
                placeholder="••••••••"
                className="h-11 bg-[#FAFAFA] border-[#E4E4E7] focus:border-[#3BAA73] focus:ring-0 text-[14px]"
                value={formData.password}
                onChange={(e) => handleChange("password", e.target.value)}
                disabled={isLoading}
              />
            </div>

            <div>
              <Label htmlFor="confirmPassword" className="text-xs font-semibold text-[#71717A] mb-1.5 block">
                {t('auth:signup.confirm_password_label')}
              </Label>
              <PasswordInput
                id="confirmPassword"
                placeholder="••••••••"
                className="h-11 bg-[#FAFAFA] border-[#E4E4E7] focus:border-[#3BAA73] focus:ring-0 text-[14px]"
                value={formData.confirmPassword}
                onChange={(e) => handleChange("confirmPassword", e.target.value)}
                disabled={isLoading}
              />
              {formData.confirmPassword && (
                <p className={`text-xs mt-1 ${formData.password === formData.confirmPassword ? "text-[#3BAA73]" : "text-destructive"}`}>
                  {formData.password === formData.confirmPassword ? "✓ Passwords match" : "Passwords do not match"}
                </p>
              )}
            </div>

            <div className="flex items-start gap-3 pt-1">
              <Checkbox
                id="terms"
                checked={formData.termsAccepted}
                onCheckedChange={(checked) => setFormData(prev => ({ ...prev, termsAccepted: checked === true }))}
                disabled={isLoading}
                className="mt-0.5"
              />
              <label htmlFor="terms" className="text-xs text-[#71717A] leading-relaxed cursor-pointer">
                I agree to the{" "}
                <Link to="/terms" target="_blank" className="text-[#3BAA73] hover:underline font-semibold">Terms &amp; Conditions</Link>
                {" "}and{" "}
                <Link to="/privacy-policy" target="_blank" className="text-[#3BAA73] hover:underline font-semibold">Privacy Policy</Link>
              </label>
            </div>

            {error && <p className="text-xs text-destructive">{error}</p>}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 bg-[#1B6B47] hover:bg-[#155c3c] text-white text-sm font-bold rounded-[10px] tracking-tight transition-colors disabled:opacity-50 mt-1"
            >
              {isLoading ? t('auth:signup.creating_account') : 'Create account →'}
            </button>
          </form>

          <p className="text-center text-sm text-[#71717A] mt-6">
            Already have an account?{" "}
            <Link to="/login" className="text-[#3BAA73] font-semibold hover:underline">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
