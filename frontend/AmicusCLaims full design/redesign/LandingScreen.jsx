function LandingScreen({ navigate }) {
  const stats = [
    { value: '10,000+', label: 'Claims Resolved' },
    { value: '₹50 Cr+', label: 'Amount Recovered' },
    { value: '4.8 / 5', label: 'User Rating' },
    { value: '48 hrs', label: 'Avg Resolution' },
  ];
  const services = [
    { icon: '📝', title: 'Draft Grievance', desc: 'AI-drafted professional letters in minutes', bg: '#F0FDF4', accent: DS.colors.primary },
    { icon: '📧', title: 'Send & Track', desc: 'Send directly and monitor delivery status', bg: '#EFF6FF', accent: '#3B82F6' },
    { icon: '⚖️', title: 'Ombudsman Path', desc: 'Guided escalation to IRDAI ombudsman', bg: '#FFF7ED', accent: '#F97316' },
    { icon: '👤', title: 'Expert Help', desc: 'Assigned legal expert for complex cases', bg: '#F5F3FF', accent: '#8B5CF6' },
  ];
  const steps = [
    { n: '01', title: 'Tell us your issue', desc: 'Enter your policy details and describe what went wrong with your claim.' },
    { n: '02', title: 'We build your case', desc: 'Our AI drafts a professional grievance letter with all legal references.' },
    { n: '03', title: 'Track to resolution', desc: 'Send, follow up, and escalate — all from one dashboard.' },
  ];

  return (
    <div style={{ fontFamily: DS.font, color: DS.colors.text, background: '#fff' }}>
      {/* NAV */}
      <nav style={{
        position: 'sticky', top: 0, zIndex: 50,
        background: 'rgba(255,255,255,0.92)', backdropFilter: 'blur(12px)',
        borderBottom: `1px solid ${DS.colors.border}`,
        padding: '14px 40px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <Logo size={32} dark />
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <Btn variant="ghost" size="sm" onClick={() => navigate('login')}>Sign in</Btn>
          <Btn variant="dark" size="sm" onClick={() => navigate('login')}>Get Started →</Btn>
        </div>
      </nav>

      {/* HERO */}
      <section style={{
        background: `linear-gradient(135deg, ${DS.colors.brandDark} 0%, #0A2E18 60%, #163B22 100%)`,
        padding: '80px 40px 100px', textAlign: 'center', position: 'relative', overflow: 'hidden',
      }}>
        {/* background texture */}
        <div style={{ position: 'absolute', inset: 0, opacity: 0.04,
          backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
          backgroundSize: '32px 32px' }} />
        <div style={{ position: 'relative', maxWidth: '680px', margin: '0 auto' }}>
          <span style={{
            display: 'inline-flex', alignItems: 'center', gap: '6px',
            background: 'rgba(0,200,83,0.15)', border: '1px solid rgba(0,200,83,0.3)',
            color: DS.colors.primary, padding: '5px 14px', borderRadius: DS.radius.full,
            fontSize: '12px', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase',
            marginBottom: '24px',
          }}>
            ✦ AI-Powered Insurance Grievance Platform
          </span>
          <h1 style={{
            fontSize: '52px', fontWeight: 800, color: '#fff', lineHeight: 1.1,
            letterSpacing: '-0.03em', marginBottom: '20px',
          }}>
            Fight your insurer.<br />
            <span style={{ color: DS.colors.primary }}>Win your claim.</span>
          </h1>
          <p style={{ fontSize: '18px', color: 'rgba(255,255,255,0.65)', lineHeight: 1.65, marginBottom: '40px', maxWidth: '480px', margin: '0 auto 40px' }}>
            AmicusClaims uses AI to draft, send, and escalate insurance grievances — so you don't need a lawyer to get what you deserve.
          </p>
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Btn variant="primary" size="lg" onClick={() => navigate('login')}>Start Your Claim Free →</Btn>
            <Btn variant="outline" size="lg" onClick={() => {}}>
              <span style={{ color: 'rgba(255,255,255,0.75)', borderColor: 'rgba(255,255,255,0.2)', background: 'rgba(255,255,255,0.06)', padding: '14px 28px', borderRadius: DS.radius.full, fontFamily: DS.font, fontWeight: 600, fontSize: '15px', border: '1.5px solid rgba(255,255,255,0.2)', cursor: 'pointer' }}>
                How it works
              </span>
            </Btn>
          </div>
          {/* floating trust card */}
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: '10px',
            background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)',
            borderRadius: DS.radius.lg, padding: '12px 20px', marginTop: '40px',
          }}>
            <div style={{ display: 'flex' }}>
              {['#4CAF50','#2196F3','#FF9800','#9C27B0','#F44336'].map((c,i) => (
                <div key={i} style={{ width: '28px', height: '28px', borderRadius: '50%', background: c, border: '2px solid rgba(255,255,255,0.3)', marginLeft: i > 0 ? '-8px' : 0 }} />
              ))}
            </div>
            <span style={{ fontSize: '13px', color: 'rgba(255,255,255,0.8)', fontWeight: 500 }}>
              <strong style={{ color: '#fff' }}>10,000+</strong> customers already using AmicusClaims
            </span>
          </div>
        </div>
      </section>

      {/* STATS BAR */}
      <section style={{
        background: DS.colors.brandDark, padding: '28px 40px',
        display: 'flex', justifyContent: 'center', gap: '0',
      }}>
        {stats.map((s, i) => (
          <React.Fragment key={i}>
            <div style={{ textAlign: 'center', padding: '0 40px' }}>
              <div style={{ fontSize: '28px', fontWeight: 800, color: DS.colors.primary, letterSpacing: '-0.02em' }}>{s.value}</div>
              <div style={{ fontSize: '12px', color: 'rgba(255,255,255,0.55)', fontWeight: 500, marginTop: '2px' }}>{s.label}</div>
            </div>
            {i < stats.length - 1 && <div style={{ width: '1px', background: 'rgba(255,255,255,0.1)', margin: '4px 0' }} />}
          </React.Fragment>
        ))}
      </section>

      {/* SERVICES */}
      <section style={{ padding: '80px 40px', background: DS.colors.bg }}>
        <div style={{ maxWidth: '960px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '48px' }}>
            <p style={{ fontSize: '12px', fontWeight: 700, color: DS.colors.primary, letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '10px' }}>What We Do</p>
            <h2 style={{ fontSize: '36px', fontWeight: 800, letterSpacing: '-0.02em' }}>Everything you need to win your case</h2>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px' }}>
            {services.map((s, i) => (
              <Card key={i} hover style={{ padding: '28px 24px' }}>
                <div style={{ width: '48px', height: '48px', borderRadius: DS.radius.md, background: s.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '22px', marginBottom: '16px' }}>{s.icon}</div>
                <h3 style={{ fontSize: '15px', fontWeight: 700, marginBottom: '8px', letterSpacing: '-0.01em' }}>{s.title}</h3>
                <p style={{ fontSize: '13px', color: DS.colors.textMuted, lineHeight: 1.6 }}>{s.desc}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section style={{ padding: '80px 40px', background: '#fff' }}>
        <div style={{ maxWidth: '860px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '52px' }}>
            <p style={{ fontSize: '12px', fontWeight: 700, color: DS.colors.primary, letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '10px' }}>How It Works</p>
            <h2 style={{ fontSize: '36px', fontWeight: 800, letterSpacing: '-0.02em' }}>Three steps to your settlement</h2>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '24px' }}>
            {steps.map((s, i) => (
              <div key={i} style={{ position: 'relative' }}>
                <Card style={{ padding: '32px 28px' }}>
                  <div style={{ fontSize: '36px', fontWeight: 900, color: DS.colors.border, letterSpacing: '-0.04em', marginBottom: '12px', fontFamily: DS.font }}>{s.n}</div>
                  <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '10px', letterSpacing: '-0.01em' }}>{s.title}</h3>
                  <p style={{ fontSize: '13px', color: DS.colors.textMuted, lineHeight: 1.65 }}>{s.desc}</p>
                </Card>
                {i < 2 && <div style={{ position: 'absolute', right: '-16px', top: '40px', color: DS.colors.border, fontSize: '20px', zIndex: 1 }}>→</div>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA BANNER */}
      <section style={{ padding: '80px 40px', background: `linear-gradient(135deg, ${DS.colors.brandDark}, #0A2E18)`, textAlign: 'center' }}>
        <h2 style={{ fontSize: '40px', fontWeight: 800, color: '#fff', letterSpacing: '-0.03em', marginBottom: '16px' }}>
          Don't let your insurer win.
        </h2>
        <p style={{ fontSize: '16px', color: 'rgba(255,255,255,0.6)', marginBottom: '36px' }}>
          Start for free. No lawyers. No paperwork. Just results.
        </p>
        <Btn variant="primary" size="lg" onClick={() => navigate('login')}>File Your Grievance Now →</Btn>
      </section>

      {/* FOOTER */}
      <footer style={{ padding: '32px 40px', background: '#0A1A0F', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Logo size={24} />
        <div style={{ display: 'flex', gap: '24px' }}>
          {['Privacy Policy', 'Terms', 'AI Transparency'].map(l => (
            <a key={l} href="#" style={{ fontSize: '12px', color: 'rgba(255,255,255,0.4)', textDecoration: 'none', fontFamily: DS.font }}>{l}</a>
          ))}
        </div>
        <span style={{ fontSize: '12px', color: 'rgba(255,255,255,0.3)' }}>© 2026 AmicusClaims</span>
      </footer>
    </div>
  );
}

Object.assign(window, { LandingScreen });
