function LoginScreen({ navigate }) {
  const [tab, setTab] = React.useState('login');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');

  return (
    <div style={{ fontFamily: DS.font, minHeight: '100vh', display: 'flex' }}>
      {/* LEFT BRAND PANEL */}
      <div style={{
        width: '44%', background: `linear-gradient(145deg, ${DS.colors.brandDark} 0%, #0A2E18 100%)`,
        padding: '48px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
        position: 'relative', overflow: 'hidden',
      }}>
        {/* grid texture */}
        <div style={{ position: 'absolute', inset: 0, opacity: 0.04,
          backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
          backgroundSize: '28px 28px' }} />
        <div style={{ position: 'relative' }}>
          <Logo size={34} />
        </div>
        <div style={{ position: 'relative' }}>
          <div style={{
            background: 'rgba(0,200,83,0.12)', border: '1px solid rgba(0,200,83,0.2)',
            borderRadius: DS.radius.xl, padding: '24px', marginBottom: '32px',
          }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px', marginBottom: '16px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: DS.radius.md, background: DS.colors.primary, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: '18px' }}>✓</div>
              <div>
                <div style={{ fontSize: '14px', fontWeight: 700, color: '#fff', marginBottom: '4px' }}>Claim Approved — ₹2,50,000</div>
                <div style={{ fontSize: '12px', color: 'rgba(255,255,255,0.5)' }}>Health Insurance · Resolved in 19 days</div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              {[100, 75, 50].map((w, i) => (
                <div key={i} style={{ height: '4px', flex: 1, borderRadius: '2px', background: i === 0 ? DS.colors.primary : 'rgba(255,255,255,0.15)' }} />
              ))}
            </div>
          </div>
          <h2 style={{ fontSize: '32px', fontWeight: 800, color: '#fff', letterSpacing: '-0.03em', lineHeight: 1.15, marginBottom: '12px' }}>
            Your claim.<br />
            <span style={{ color: DS.colors.primary }}>We fight for it.</span>
          </h2>
          <p style={{ fontSize: '15px', color: 'rgba(255,255,255,0.55)', lineHeight: 1.6 }}>
            India's smartest insurance grievance platform. AI-drafted letters, expert guidance, IRDAI escalation.
          </p>
        </div>
        <div style={{ position: 'relative', display: 'flex', gap: '20px' }}>
          {[['10K+', 'Claims filed'], ['₹50Cr', 'Recovered'], ['4.8★', 'Rating']].map(([v, l]) => (
            <div key={l}>
              <div style={{ fontSize: '18px', fontWeight: 800, color: DS.colors.primary }}>{v}</div>
              <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.4)', fontWeight: 500 }}>{l}</div>
            </div>
          ))}
        </div>
      </div>

      {/* RIGHT FORM PANEL */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '48px', background: DS.colors.bg }}>
        <div style={{ width: '100%', maxWidth: '400px' }}>
          {/* Tabs */}
          <div style={{ display: 'flex', background: DS.colors.surface, border: `1px solid ${DS.colors.border}`, borderRadius: DS.radius.lg, padding: '4px', marginBottom: '32px' }}>
            {['login', 'signup'].map(t => (
              <button key={t} onClick={() => setTab(t)} style={{
                flex: 1, padding: '9px', borderRadius: DS.radius.md, border: 'none', cursor: 'pointer',
                fontFamily: DS.font, fontWeight: 600, fontSize: '14px', transition: 'all 0.15s',
                background: tab === t ? DS.colors.brandDark : 'transparent',
                color: tab === t ? '#fff' : DS.colors.textMuted,
              }}>
                {t === 'login' ? 'Sign In' : 'Sign Up'}
              </button>
            ))}
          </div>

          <h2 style={{ fontSize: '26px', fontWeight: 800, letterSpacing: '-0.02em', marginBottom: '6px' }}>
            {tab === 'login' ? 'Welcome back' : 'Create account'}
          </h2>
          <p style={{ fontSize: '14px', color: DS.colors.textMuted, marginBottom: '28px' }}>
            {tab === 'login' ? 'Sign in to your AmicusClaims account' : 'Start resolving your insurance dispute today'}
          </p>

          {/* Google */}
          <button style={{
            width: '100%', padding: '12px', border: `1.5px solid ${DS.colors.border}`,
            borderRadius: DS.radius.md, background: DS.colors.surface, cursor: 'pointer',
            fontFamily: DS.font, fontWeight: 600, fontSize: '14px', color: DS.colors.text,
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px',
            marginBottom: '24px', transition: 'border 0.15s',
          }}
            onMouseEnter={e => e.currentTarget.style.borderColor = DS.colors.primary}
            onMouseLeave={e => e.currentTarget.style.borderColor = DS.colors.border}
          >
            <svg width="18" height="18" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            Continue with Google
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
            <div style={{ flex: 1, height: '1px', background: DS.colors.border }} />
            <span style={{ fontSize: '12px', color: DS.colors.textSubtle, fontWeight: 500 }}>or with email</span>
            <div style={{ flex: 1, height: '1px', background: DS.colors.border }} />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px' }}>
            {tab === 'signup' && (
              <Input label="Full Name" placeholder="Rajesh Kumar" value="" onChange={() => {}} />
            )}
            <Input label="Email address" placeholder="you@gmail.com" type="email" value={email} onChange={e => setEmail(e.target.value)} />
            <div>
              <Input label="Password" placeholder="••••••••" type="password" value={password} onChange={e => setPassword(e.target.value)} />
              {tab === 'login' && (
                <div style={{ textAlign: 'right', marginTop: '6px' }}>
                  <a href="#" style={{ fontSize: '12px', color: DS.colors.primary, fontWeight: 600, textDecoration: 'none', fontFamily: DS.font }}>Forgot password?</a>
                </div>
              )}
            </div>
          </div>

          <Btn fullWidth variant="dark" size="lg" onClick={() => navigate('dashboard')}>
            {tab === 'login' ? 'Sign In →' : 'Create Account →'}
          </Btn>

          {tab === 'signup' && (
            <p style={{ fontSize: '11px', color: DS.colors.textSubtle, textAlign: 'center', marginTop: '16px', lineHeight: 1.6 }}>
              By signing up, you agree to our <a href="#" style={{ color: DS.colors.primary }}>Terms of Service</a> and <a href="#" style={{ color: DS.colors.primary }}>Privacy Policy</a>.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
Object.assign(window, { LoginScreen });
