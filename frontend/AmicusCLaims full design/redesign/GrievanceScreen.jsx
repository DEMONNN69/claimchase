function GrievanceScreen({ navigate }) {
  const [step, setStep] = React.useState(1);
  const [form, setForm] = React.useState({
    insurance_type: '', policy_number: '', incident_date: '',
    claim_amount: '', description: '',
  });
  const [claimDisplay, setClaimDisplay] = React.useState('');

  const insuranceTypes = [
    { value: 'health', label: 'Health Insurance', icon: '🏥' },
    { value: 'life', label: 'Life Insurance', icon: '🛡️' },
    { value: 'motor', label: 'Motor Insurance', icon: '🚗' },
    { value: 'home', label: 'Home Insurance', icon: '🏠' },
    { value: 'travel', label: 'Travel Insurance', icon: '✈️' },
    { value: 'consumer', label: 'Consumer Dispute', icon: '⚖️' },
  ];

  const docRequirements = {
    health: ['Policy Document', 'Hospital Bills', 'Discharge Summary', 'Claim Rejection Letter'],
    motor: ['RC Book', 'Insurance Policy', 'FIR Copy', 'Repair Estimate'],
    life: ['Policy Bond', 'Death Certificate (if applicable)', 'Medical Reports'],
    home: ['Policy Document', 'Property Papers', 'Damage Photos'],
    travel: ['Policy Document', 'Trip Itinerary', 'Medical/Loss Receipts'],
    consumer: ['Bill / Invoice', 'Correspondence with Company', 'Product Photos'],
  };
  const docs = docRequirements[form.insurance_type] || ['Policy Document', 'Rejection Letter', 'Supporting Documents'];

  const [uploadedDocs, setUploadedDocs] = React.useState({});

  const stepTitles = ['Details', 'Documents', 'Review'];
  const canNext1 = form.insurance_type && form.policy_number && form.incident_date && form.description;
  const canNext2 = true; // simplified

  function formatCurrency(val) {
    const n = val.replace(/\D/g, '');
    if (!n) return '';
    return parseInt(n).toLocaleString('en-IN');
  }

  return (
    <div style={{ fontFamily: DS.font, minHeight: '100vh', display: 'flex' }}>

      {/* LEFT PANEL */}
      <div style={{
        width: '380px', flexShrink: 0,
        background: `linear-gradient(155deg, ${DS.colors.brandDark} 0%, #0A2E18 100%)`,
        padding: '40px 36px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
        position: 'sticky', top: 0, height: '100vh',
      }}>
        <div>
          <div onClick={() => navigate('dashboard')} style={{ cursor: 'pointer', marginBottom: '40px' }}>
            <Logo size={28} />
          </div>
          <p style={{ fontSize: '11px', fontWeight: 700, color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '32px' }}>File New Grievance</p>
          {/* Stepper vertical */}
          {stepTitles.map((t, i) => (
            <div key={i} style={{ display: 'flex', gap: '16px', marginBottom: i < 2 ? '0' : '0', alignItems: 'flex-start' }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <div style={{
                  width: '32px', height: '32px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontWeight: 700, fontSize: '13px', flexShrink: 0, transition: 'all 0.2s',
                  background: i + 1 < step ? DS.colors.primary : i + 1 === step ? '#fff' : 'rgba(255,255,255,0.1)',
                  color: i + 1 < step ? '#fff' : i + 1 === step ? DS.colors.brandDark : 'rgba(255,255,255,0.3)',
                }}>
                  {i + 1 < step ? '✓' : i + 1}
                </div>
                {i < 2 && <div style={{ width: '1.5px', height: '40px', background: i + 1 < step ? DS.colors.primary : 'rgba(255,255,255,0.1)', margin: '4px 0' }} />}
              </div>
              <div style={{ paddingTop: '4px', paddingBottom: i < 2 ? '0' : '0' }}>
                <div style={{ fontSize: '14px', fontWeight: 700, color: i + 1 <= step ? '#fff' : 'rgba(255,255,255,0.3)', marginBottom: '2px' }}>{t}</div>
                <div style={{ fontSize: '12px', color: 'rgba(255,255,255,0.35)' }}>
                  {['Your insurance details', 'Required documents', 'Confirm & submit'][i]}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div>
          <div style={{ background: 'rgba(0,200,83,0.1)', border: '1px solid rgba(0,200,83,0.2)', borderRadius: DS.radius.lg, padding: '18px' }}>
            <div style={{ fontSize: '13px', fontWeight: 700, color: DS.colors.primary, marginBottom: '6px' }}>🔒 Secure & Confidential</div>
            <div style={{ fontSize: '12px', color: 'rgba(255,255,255,0.5)', lineHeight: 1.6 }}>Your data is encrypted. AI drafts are reviewed by you before any submission.</div>
          </div>
        </div>
      </div>

      {/* RIGHT CONTENT */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: DS.colors.bg, overflow: 'auto' }}>
        {/* progress bar */}
        <div style={{ height: '3px', background: DS.colors.border }}>
          <div style={{ height: '100%', width: `${(step / 3) * 100}%`, background: DS.colors.primary, transition: 'width 0.3s ease' }} />
        </div>

        <div style={{ flex: 1, padding: '48px', maxWidth: '640px' }}>
          <div style={{ fontSize: '12px', color: DS.colors.textSubtle, fontWeight: 600, marginBottom: '28px' }}>STEP {step} OF 3</div>

          {/* STEP 1 */}
          {step === 1 && (
            <div>
              <h1 style={{ fontSize: '28px', fontWeight: 800, letterSpacing: '-0.02em', marginBottom: '6px' }}>What's your insurance issue?</h1>
              <p style={{ fontSize: '14px', color: DS.colors.textMuted, marginBottom: '32px' }}>Tell us the basics — we'll build your case from here.</p>

              <div style={{ marginBottom: '24px' }}>
                <label style={{ fontSize: '13px', fontWeight: 700, color: DS.colors.text, display: 'block', marginBottom: '10px' }}>Insurance Type <span style={{ color: DS.colors.danger }}>*</span></label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
                  {insuranceTypes.map(t => (
                    <div key={t.value} onClick={() => setForm(f => ({ ...f, insurance_type: t.value }))} style={{
                      padding: '14px 12px', borderRadius: DS.radius.md, cursor: 'pointer', textAlign: 'center',
                      border: `2px solid ${form.insurance_type === t.value ? DS.colors.primary : DS.colors.border}`,
                      background: form.insurance_type === t.value ? '#F0FDF4' : DS.colors.surface,
                      transition: 'all 0.15s',
                    }}>
                      <div style={{ fontSize: '22px', marginBottom: '6px' }}>{t.icon}</div>
                      <div style={{ fontSize: '12px', fontWeight: 700, color: form.insurance_type === t.value ? DS.colors.brandDark : DS.colors.text }}>{t.label}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '18px', marginBottom: '32px' }}>
                <Input label="Policy Number *" placeholder="e.g. POL-1234567" value={form.policy_number} onChange={e => setForm(f => ({ ...f, policy_number: e.target.value }))} />
                <Input label="Date of Incident *" type="date" value={form.incident_date} onChange={e => setForm(f => ({ ...f, incident_date: e.target.value }))} />
                <div>
                  <label style={{ fontSize: '13px', fontWeight: 700, color: DS.colors.text, display: 'block', marginBottom: '8px' }}>Claim Amount (optional)</label>
                  <div style={{ position: 'relative' }}>
                    <span style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', fontSize: '18px', fontWeight: 700, color: DS.colors.textMuted }}>₹</span>
                    <input type="text" placeholder="0" value={claimDisplay}
                      onChange={e => { const d = formatCurrency(e.target.value); setClaimDisplay(d); setForm(f => ({ ...f, claim_amount: e.target.value.replace(/\D/g, '') })); }}
                      style={{ width: '100%', padding: '13px 14px 13px 34px', fontSize: '22px', fontWeight: 800, fontFamily: DS.font, border: `1.5px solid ${DS.colors.border}`, borderRadius: DS.radius.md, outline: 'none', color: DS.colors.text, background: DS.colors.surface, letterSpacing: '-0.02em' }}
                      onFocus={e => e.target.style.borderColor = DS.colors.primary}
                      onBlur={e => e.target.style.borderColor = DS.colors.border}
                    />
                  </div>
                  {form.claim_amount && <div style={{ marginTop: '8px', padding: '10px 14px', background: '#F0FDF4', borderRadius: DS.radius.md, fontSize: '12px', fontWeight: 600, color: DS.colors.brandDark }}>
                    Minimum claim threshold: ₹20,000 · Entered: ₹{parseInt(form.claim_amount || 0).toLocaleString('en-IN')}
                  </div>}
                </div>
                <Textarea label="Describe your grievance *" placeholder="What happened? Why was the claim rejected? What resolution are you seeking?" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={5} />
              </div>
            </div>
          )}

          {/* STEP 2 */}
          {step === 2 && (
            <div>
              <h1 style={{ fontSize: '28px', fontWeight: 800, letterSpacing: '-0.02em', marginBottom: '6px' }}>Upload your documents</h1>
              <p style={{ fontSize: '14px', color: DS.colors.textMuted, marginBottom: '32px' }}>
                Required documents for <strong>{form.insurance_type}</strong> insurance claim. Upload what you have — mark as pending if unavailable.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '32px' }}>
                {docs.map((doc, i) => (
                  <div key={i} style={{
                    background: DS.colors.surface, borderRadius: DS.radius.md,
                    border: `1.5px solid ${uploadedDocs[doc] ? DS.colors.primary : DS.colors.border}`,
                    padding: '16px 18px', display: 'flex', alignItems: 'center', gap: '14px', cursor: 'pointer',
                    transition: 'border 0.15s',
                  }} onClick={() => setUploadedDocs(d => ({ ...d, [doc]: !d[doc] }))}>
                    <div style={{
                      width: '36px', height: '36px', borderRadius: DS.radius.md, flexShrink: 0,
                      background: uploadedDocs[doc] ? '#F0FDF4' : DS.colors.bg, display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                      {uploadedDocs[doc]
                        ? <span style={{ color: DS.colors.primary, fontSize: '16px' }}>✓</span>
                        : <span style={{ fontSize: '14px' }}>📄</span>}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '14px', fontWeight: 600, color: DS.colors.text }}>{doc}</div>
                      <div style={{ fontSize: '12px', color: DS.colors.textSubtle, marginTop: '2px' }}>{i === 0 ? 'Required' : 'Recommended'}</div>
                    </div>
                    <div style={{
                      padding: '6px 14px', borderRadius: DS.radius.full, fontSize: '12px', fontWeight: 600,
                      background: uploadedDocs[doc] ? '#F0FDF4' : DS.colors.bg,
                      color: uploadedDocs[doc] ? DS.colors.primary : DS.colors.textSubtle,
                      border: `1px solid ${uploadedDocs[doc] ? DS.colors.primary : DS.colors.border}`,
                    }}>
                      {uploadedDocs[doc] ? 'Uploaded ✓' : '+ Upload'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 3 */}
          {step === 3 && (
            <div>
              <h1 style={{ fontSize: '28px', fontWeight: 800, letterSpacing: '-0.02em', marginBottom: '6px' }}>Review & Submit</h1>
              <p style={{ fontSize: '14px', color: DS.colors.textMuted, marginBottom: '32px' }}>Everything looks good? Our AI will draft your professional grievance letter after submission.</p>

              <Card style={{ padding: '24px', marginBottom: '16px' }}>
                <div style={{ fontSize: '12px', fontWeight: 700, color: DS.colors.textSubtle, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '16px' }}>Case Details</div>
                {[
                  ['Insurance Type', form.insurance_type || '—'],
                  ['Policy Number', form.policy_number || '—'],
                  ['Incident Date', form.incident_date || '—'],
                  ['Claim Amount', form.claim_amount ? `₹${parseInt(form.claim_amount).toLocaleString('en-IN')}` : 'Not specified'],
                ].map(([k, v]) => (
                  <div key={k} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: `1px solid ${DS.colors.border}` }}>
                    <span style={{ fontSize: '13px', color: DS.colors.textMuted, fontWeight: 500 }}>{k}</span>
                    <span style={{ fontSize: '13px', fontWeight: 700, color: DS.colors.text, textTransform: 'capitalize' }}>{v}</span>
                  </div>
                ))}
                <div style={{ paddingTop: '12px' }}>
                  <div style={{ fontSize: '12px', color: DS.colors.textMuted, marginBottom: '6px', fontWeight: 600 }}>Description</div>
                  <p style={{ fontSize: '13px', color: DS.colors.text, lineHeight: 1.65 }}>{form.description || '—'}</p>
                </div>
              </Card>

              <Card style={{ padding: '20px 24px', marginBottom: '24px' }}>
                <div style={{ fontSize: '12px', fontWeight: 700, color: DS.colors.textSubtle, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '12px' }}>Documents</div>
                {Object.keys(uploadedDocs).filter(d => uploadedDocs[d]).map(d => (
                  <div key={d} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '6px 0' }}>
                    <span style={{ color: DS.colors.primary }}>✓</span>
                    <span style={{ fontSize: '13px', color: DS.colors.text, fontWeight: 500 }}>{d}</span>
                  </div>
                ))}
                {Object.keys(uploadedDocs).filter(d => uploadedDocs[d]).length === 0 && (
                  <span style={{ fontSize: '13px', color: DS.colors.textSubtle }}>No documents uploaded</span>
                )}
              </Card>

              <div style={{ background: '#F0FDF4', border: `1px solid ${DS.colors.primary}20`, borderRadius: DS.radius.md, padding: '16px 18px', marginBottom: '24px' }}>
                <div style={{ fontSize: '13px', color: DS.colors.brandDark, lineHeight: 1.6 }}>
                  <strong>What happens next:</strong> We'll generate a professional grievance letter using AI. You'll review and approve it before anything is sent to your insurance company.
                </div>
              </div>
            </div>
          )}
        </div>

        {/* STICKY FOOTER */}
        <div style={{ position: 'sticky', bottom: 0, background: DS.colors.surface, borderTop: `1px solid ${DS.colors.border}`, padding: '20px 48px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button onClick={() => step > 1 ? setStep(s => s - 1) : navigate('dashboard')} style={{ background: 'none', border: 'none', fontFamily: DS.font, fontSize: '14px', fontWeight: 600, color: DS.colors.textMuted, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}>
            ← {step === 1 ? 'Back to Dashboard' : 'Previous'}
          </button>
          <Btn variant="dark" size="lg" onClick={() => step < 3 ? setStep(s => s + 1) : navigate('dashboard')} disabled={step === 1 && !canNext1}>
            {step === 3 ? 'Submit Grievance →' : 'Continue →'}
          </Btn>
        </div>
      </div>
    </div>
  );
}
Object.assign(window, { GrievanceScreen });
