function CasesScreen({ navigate }) {
  const [search, setSearch] = React.useState('');
  const [filter, setFilter] = React.useState('all');

  const cases = [
    { id: 1, number: 'AC-2024-0892', company: 'Star Health Insurance', type: 'Health', status: 'in_review', amount: '₹2,50,000', date: 'Dec 12, 2024', progress: 65, lastUpdate: 'Document review in progress', days: 19 },
    { id: 2, number: 'AC-2024-0751', company: 'HDFC ERGO General', type: 'Motor', status: 'submitted', amount: '₹84,000', date: 'Nov 28, 2024', progress: 35, lastUpdate: 'Submitted to insurance company', days: 7 },
    { id: 3, number: 'AC-2024-0610', company: 'LIC of India', type: 'Life', status: 'resolved', amount: '₹5,00,000', date: 'Oct 15, 2024', progress: 100, lastUpdate: 'Claim approved — ₹5,00,000 disbursed', days: 31 },
    { id: 4, number: 'AC-2024-0534', company: 'Bajaj Allianz', type: 'Health', status: 'draft', amount: '₹1,20,000', date: 'Sep 30, 2024', progress: 10, lastUpdate: 'Draft saved — continue editing', days: 2 },
    { id: 5, number: 'AC-2024-0421', company: 'New India Assurance', type: 'Motor', status: 'rejected', amount: '₹45,000', date: 'Aug 12, 2024', progress: 0, lastUpdate: 'Claim rejected — appeal available', days: 60 },
  ];

  const filters = [
    { key: 'all', label: 'All Cases', count: cases.length },
    { key: 'draft', label: 'Draft', count: cases.filter(c => c.status === 'draft').length },
    { key: 'submitted', label: 'Active', count: cases.filter(c => ['submitted','in_review'].includes(c.status)).length },
    { key: 'resolved', label: 'Resolved', count: cases.filter(c => c.status === 'resolved').length },
    { key: 'rejected', label: 'Rejected', count: cases.filter(c => c.status === 'rejected').length },
  ];

  const progressColor = s => s === 'resolved' ? DS.colors.primary : s === 'rejected' ? DS.colors.danger : s === 'draft' ? DS.colors.amber : DS.colors.brandDark;

  const filtered = cases.filter(c => {
    const matchSearch = c.company.toLowerCase().includes(search.toLowerCase()) || c.number.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === 'all' || c.status === filter || (filter === 'submitted' && ['submitted','in_review'].includes(c.status));
    return matchSearch && matchFilter;
  });

  const totalAmount = cases.filter(c => c.status === 'resolved').reduce((a, c) => a + parseInt(c.amount.replace(/[^\d]/g, '')), 0);

  return (
    <div style={{ fontFamily: DS.font, background: DS.colors.bg, minHeight: '100vh' }}>
      {/* TOPBAR */}
      <div style={{
        background: DS.colors.surface, borderBottom: `1px solid ${DS.colors.border}`,
        padding: '16px 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        position: 'sticky', top: 0, zIndex: 40,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
          <button onClick={() => navigate('dashboard')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: DS.colors.textMuted, display: 'flex', alignItems: 'center', gap: '6px', fontFamily: DS.font, fontSize: '14px', fontWeight: 600 }}>
            ← Dashboard
          </button>
          <div style={{ width: '1px', height: '20px', background: DS.colors.border }} />
          <h1 style={{ fontSize: '16px', fontWeight: 800, color: DS.colors.text, letterSpacing: '-0.01em' }}>My Cases</h1>
        </div>
        <Btn variant="dark" size="sm" onClick={() => navigate('grievance')}>+ New Grievance</Btn>
      </div>

      <div style={{ maxWidth: '900px', margin: '0 auto', padding: '32px' }}>

        {/* SUMMARY CARDS */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '32px' }}>
          {[
            { label: 'Total Cases', value: cases.length, sub: 'All time', icon: '📁' },
            { label: 'Active Cases', value: cases.filter(c => ['submitted','in_review'].includes(c.status)).length, sub: 'Currently tracking', icon: '⏱️' },
            { label: 'Amount Recovered', value: `₹${(totalAmount / 100000).toFixed(1)}L`, sub: 'Resolved claims', icon: '💰' },
          ].map((s, i) => (
            <Card key={i} style={{ padding: '20px 24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ width: '44px', height: '44px', borderRadius: DS.radius.md, background: DS.colors.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px', flexShrink: 0 }}>{s.icon}</div>
              <div>
                <div style={{ fontSize: '22px', fontWeight: 800, color: DS.colors.text, letterSpacing: '-0.02em' }}>{s.value}</div>
                <div style={{ fontSize: '12px', color: DS.colors.textSubtle, fontWeight: 500 }}>{s.label}</div>
              </div>
            </Card>
          ))}
        </div>

        {/* SEARCH + FILTERS */}
        <div style={{ marginBottom: '20px' }}>
          <div style={{ position: 'relative', marginBottom: '16px' }}>
            <svg width="16" height="16" fill="none" stroke={DS.colors.textSubtle} strokeWidth="2" viewBox="0 0 24 24" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }}>
              <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
            </svg>
            <input
              type="text" placeholder="Search by company, case number…" value={search}
              onChange={e => setSearch(e.target.value)}
              style={{
                width: '100%', padding: '12px 14px 12px 40px', fontSize: '14px', fontFamily: DS.font,
                border: `1.5px solid ${DS.colors.border}`, borderRadius: DS.radius.md,
                outline: 'none', background: DS.colors.surface, color: DS.colors.text,
              }}
              onFocus={e => e.target.style.borderColor = DS.colors.primary}
              onBlur={e => e.target.style.borderColor = DS.colors.border}
            />
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {filters.map(f => (
              <button key={f.key} onClick={() => setFilter(f.key)} style={{
                padding: '7px 16px', borderRadius: DS.radius.full, fontSize: '13px', fontWeight: 600,
                fontFamily: DS.font, cursor: 'pointer', transition: 'all 0.15s', border: 'none',
                background: filter === f.key ? DS.colors.brandDark : DS.colors.surface,
                color: filter === f.key ? '#fff' : DS.colors.textMuted,
                border: filter === f.key ? 'none' : `1px solid ${DS.colors.border}`,
              }}>
                {f.label} {f.count > 0 && <span style={{ opacity: 0.7, marginLeft: '4px' }}>{f.count}</span>}
              </button>
            ))}
          </div>
        </div>

        {/* CASE LIST */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {filtered.length === 0 && (
            <Card style={{ padding: '48px', textAlign: 'center' }}>
              <div style={{ fontSize: '32px', marginBottom: '12px' }}>📂</div>
              <div style={{ fontSize: '16px', fontWeight: 700, color: DS.colors.text, marginBottom: '6px' }}>No cases found</div>
              <div style={{ fontSize: '13px', color: DS.colors.textSubtle }}>Try a different search or filter</div>
            </Card>
          )}
          {filtered.map(c => (
            <Card key={c.id} hover style={{ padding: '22px 26px', cursor: 'pointer' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px', justifyContent: 'space-between' }}>
                {/* left */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '15px', fontWeight: 800, color: DS.colors.text, letterSpacing: '-0.01em' }}>{c.company}</span>
                    <StatusBadge status={c.status} />
                    <span style={{ fontSize: '11px', color: DS.colors.textSubtle, background: DS.colors.bg, padding: '2px 8px', borderRadius: DS.radius.full, fontWeight: 600 }}>{c.type}</span>
                  </div>
                  <div style={{ fontSize: '12px', color: DS.colors.textSubtle, marginBottom: '12px' }}>
                    {c.number} · Filed {c.date} · {c.days} days active
                  </div>
                  {/* Progress */}
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '5px' }}>
                      <span style={{ fontSize: '11px', color: DS.colors.textSubtle, fontWeight: 600 }}>
                        {c.lastUpdate}
                      </span>
                      <span style={{ fontSize: '11px', fontWeight: 700, color: progressColor(c.status) }}>{c.progress}%</span>
                    </div>
                    <div style={{ height: '5px', background: DS.colors.bg, borderRadius: '3px', overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${c.progress}%`, background: progressColor(c.status), borderRadius: '3px', transition: 'width 0.3s' }} />
                    </div>
                  </div>
                </div>
                {/* right */}
                <div style={{ textAlign: 'right', flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '12px' }}>
                  <div>
                    <div style={{ fontSize: '18px', fontWeight: 800, color: DS.colors.text, letterSpacing: '-0.02em' }}>{c.amount}</div>
                    <div style={{ fontSize: '11px', color: DS.colors.textSubtle, fontWeight: 500 }}>Claim amount</div>
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    {c.status === 'draft' && (
                      <Btn variant="outline" size="sm" onClick={e => { e.stopPropagation(); navigate('grievance'); }}>Edit Draft</Btn>
                    )}
                    {c.status === 'rejected' && (
                      <Btn variant="danger" size="sm">Appeal Now</Btn>
                    )}
                    <Btn variant="dark" size="sm">View →</Btn>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>

        {filtered.length > 0 && (
          <div style={{ textAlign: 'center', marginTop: '24px', fontSize: '12px', color: DS.colors.textSubtle }}>
            Showing {filtered.length} of {cases.length} cases
          </div>
        )}
      </div>
    </div>
  );
}
Object.assign(window, { CasesScreen });
