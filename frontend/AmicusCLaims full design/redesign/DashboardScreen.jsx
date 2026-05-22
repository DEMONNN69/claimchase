function DashboardScreen({ navigate }) {
  const cases = [
    { id: 1, number: 'AC-2024-0892', company: 'Star Health Insurance', type: 'Health', status: 'in_review', amount: '₹2,50,000', date: 'Dec 12, 2024', progress: 65 },
    { id: 2, number: 'AC-2024-0751', company: 'HDFC ERGO', type: 'Motor', status: 'submitted', amount: '₹84,000', date: 'Nov 28, 2024', progress: 35 },
    { id: 3, number: 'AC-2024-0610', company: 'LIC of India', type: 'Life', status: 'resolved', amount: '₹5,00,000', date: 'Oct 15, 2024', progress: 100 },
  ];

  const stats = [
    { label: 'Total Cases', value: '3', change: '+1 this month', up: true },
    { label: 'Active', value: '2', change: 'In progress', up: true },
    { label: 'Resolved', value: '1', change: '₹5L recovered', up: true },
    { label: 'Avg. Days', value: '24', change: '-3 vs last', up: true },
  ];

  const quickActions = [
    { icon: '＋', label: 'New Grievance', desc: 'File a new case', primary: true, action: 'grievance' },
    { icon: '📁', label: 'My Cases', desc: 'View all cases', primary: false, action: 'cases' },
    { icon: '⚖️', label: 'Ombudsman Guide', desc: 'Escalation help', primary: false, action: null },
    { icon: '👤', label: 'Get Expert', desc: 'Legal assistance', primary: false, action: null },
  ];

  return (
    <div style={{ fontFamily: DS.font, background: DS.colors.bg, minHeight: '100vh' }}>
      {/* TOPBAR */}
      <div style={{
        background: DS.colors.surface, borderBottom: `1px solid ${DS.colors.border}`,
        padding: '16px 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        position: 'sticky', top: 0, zIndex: 40,
      }}>
        <Logo size={28} dark />
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          {/* notification bell */}
          <div style={{ position: 'relative', cursor: 'pointer' }}>
            <svg width="20" height="20" fill="none" stroke={DS.colors.textMuted} strokeWidth="2" viewBox="0 0 24 24">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
              <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
            </svg>
            <span style={{ position: 'absolute', top: '-3px', right: '-3px', width: '8px', height: '8px', background: DS.colors.danger, borderRadius: '50%', border: '1.5px solid #fff' }} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
            <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: DS.colors.brandDark, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: '13px', fontWeight: 700 }}>R</div>
            <span style={{ fontSize: '14px', fontWeight: 600, color: DS.colors.text }}>Rajesh</span>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: '1040px', margin: '0 auto', padding: '32px' }}>

        {/* GREETING */}
        <div style={{ marginBottom: '28px' }}>
          <h1 style={{ fontSize: '26px', fontWeight: 800, letterSpacing: '-0.02em', marginBottom: '4px' }}>
            Good morning, Rajesh 👋
          </h1>
          <p style={{ fontSize: '14px', color: DS.colors.textMuted }}>Here's what's happening with your insurance claims.</p>
        </div>

        {/* STATS ROW */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '28px' }}>
          {stats.map((s, i) => (
            <Card key={i} style={{ padding: '20px 22px' }}>
              <div style={{ fontSize: '11px', fontWeight: 700, color: DS.colors.textSubtle, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '8px' }}>{s.label}</div>
              <div style={{ fontSize: '28px', fontWeight: 800, color: DS.colors.text, letterSpacing: '-0.03em', marginBottom: '4px' }}>{s.value}</div>
              <div style={{ fontSize: '12px', color: DS.colors.primary, fontWeight: 600 }}>{s.change}</div>
            </Card>
          ))}
        </div>

        {/* ACTIVE CASE HIGHLIGHT */}
        <Card style={{ marginBottom: '28px', overflow: 'hidden', background: `linear-gradient(135deg, ${DS.colors.brandDark} 0%, #0A2E18 100%)` }}>
          <div style={{ padding: '28px 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '24px' }}>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
                <Badge color="green">In Review</Badge>
                <span style={{ fontSize: '12px', color: 'rgba(255,255,255,0.45)', fontWeight: 500 }}>Most Recent Case</span>
              </div>
              <div style={{ fontSize: '20px', fontWeight: 800, color: '#fff', letterSpacing: '-0.02em', marginBottom: '4px' }}>Star Health Insurance — ₹2,50,000</div>
              <div style={{ fontSize: '13px', color: 'rgba(255,255,255,0.55)', marginBottom: '20px' }}>Health Insurance · AC-2024-0892 · Filed Dec 12, 2024</div>
              <div style={{ marginBottom: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <span style={{ fontSize: '12px', color: 'rgba(255,255,255,0.55)', fontWeight: 500 }}>Case Progress</span>
                  <span style={{ fontSize: '12px', color: DS.colors.primary, fontWeight: 700 }}>65%</span>
                </div>
                <div style={{ height: '6px', background: 'rgba(255,255,255,0.12)', borderRadius: '3px', overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: '65%', background: DS.colors.primary, borderRadius: '3px', transition: 'width 0.3s' }} />
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0', marginTop: '16px' }}>
                {['Drafted', 'Submitted', 'In Review', 'Resolved'].map((step, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: i <= 2 ? DS.colors.primary : 'rgba(255,255,255,0.2)' }} />
                    <span style={{ fontSize: '11px', color: i <= 2 ? DS.colors.primary : 'rgba(255,255,255,0.3)', fontWeight: i === 2 ? 700 : 500 }}>{step}</span>
                    {i < 3 && <div style={{ width: '16px', height: '1px', background: i < 2 ? DS.colors.primary : 'rgba(255,255,255,0.15)', margin: '0 4px' }} />}
                  </div>
                ))}
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', flexShrink: 0 }}>
              <Btn variant="primary" size="sm" onClick={() => navigate('cases')}>View Details</Btn>
              <button style={{ padding: '8px 16px', borderRadius: DS.radius.full, border: '1.5px solid rgba(255,255,255,0.2)', background: 'transparent', color: 'rgba(255,255,255,0.7)', fontSize: '13px', fontWeight: 600, cursor: 'pointer', fontFamily: DS.font }}>Send Follow-up</button>
            </div>
          </div>
        </Card>

        {/* GRID: Quick Actions + All Cases */}
        <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: '24px', alignItems: 'start' }}>

          {/* Quick Actions */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <h2 style={{ fontSize: '14px', fontWeight: 700, color: DS.colors.textMuted, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '4px' }}>Quick Actions</h2>
            {quickActions.map((a, i) => (
              <Card key={i} hover style={{ padding: '16px 18px', cursor: 'pointer', background: a.primary ? DS.colors.brandDark : DS.colors.surface }} onClick={() => a.action && navigate(a.action)}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div style={{ width: '38px', height: '38px', borderRadius: DS.radius.md, background: a.primary ? 'rgba(0,200,83,0.15)' : DS.colors.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px', flexShrink: 0 }}>{a.icon}</div>
                  <div>
                    <div style={{ fontSize: '14px', fontWeight: 700, color: a.primary ? '#fff' : DS.colors.text, marginBottom: '1px' }}>{a.label}</div>
                    <div style={{ fontSize: '12px', color: a.primary ? 'rgba(255,255,255,0.5)' : DS.colors.textSubtle }}>{a.desc}</div>
                  </div>
                </div>
              </Card>
            ))}
          </div>

          {/* Recent Cases */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <h2 style={{ fontSize: '14px', fontWeight: 700, color: DS.colors.textMuted, textTransform: 'uppercase', letterSpacing: '0.06em' }}>All Cases</h2>
              <Btn variant="ghost" size="sm" onClick={() => navigate('cases')}>View all →</Btn>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {cases.map(c => (
                <Card key={c.id} hover style={{ padding: '18px 22px', cursor: 'pointer' }} onClick={() => navigate('cases')}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px' }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                        <span style={{ fontSize: '14px', fontWeight: 700, color: DS.colors.text }}>{c.company}</span>
                        <StatusBadge status={c.status} />
                      </div>
                      <div style={{ fontSize: '12px', color: DS.colors.textSubtle }}>{c.number} · {c.type} · {c.date}</div>
                      <div style={{ marginTop: '10px', height: '3px', background: DS.colors.bg, borderRadius: '2px', overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: `${c.progress}%`, background: c.status === 'resolved' ? DS.colors.primary : c.status === 'rejected' ? DS.colors.danger : DS.colors.brandDark, borderRadius: '2px' }} />
                      </div>
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <div style={{ fontSize: '16px', fontWeight: 800, color: DS.colors.text, letterSpacing: '-0.02em' }}>{c.amount}</div>
                      <div style={{ fontSize: '11px', color: DS.colors.textSubtle, marginTop: '2px' }}>Claim amount</div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
Object.assign(window, { DashboardScreen });
