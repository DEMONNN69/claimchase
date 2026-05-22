// AmicusClaims Design System — Green Brand
// Tokens, base components, layout primitives

const DS = {
  colors: {
    primary: '#00C853',
    primaryDark: '#009624',
    brandDark: '#0D3D1F',
    bg: '#F5FAF6',
    surface: '#FFFFFF',
    border: '#DFF0E4',
    borderStrong: '#B8D9C1',
    text: '#0A1A0F',
    textMuted: '#527A5A',
    textSubtle: '#8FAF96',
    success: '#00C853',
    warning: '#F59E0B',
    danger: '#EF4444',
    dangerBg: '#FEF2F2',
    amber: '#F59E0B',
    amberBg: '#FFFBEB',
    blue: '#3B82F6',
    blueBg: '#EFF6FF',
    purple: '#8B5CF6',
    purpleBg: '#F5F3FF',
  },
  font: "'Plus Jakarta Sans', sans-serif",
  radius: { sm: '8px', md: '12px', lg: '16px', xl: '20px', full: '999px' },
  shadow: {
    sm: '0 1px 3px rgba(0,0,0,0.07)',
    md: '0 4px 16px rgba(0,0,0,0.08)',
    lg: '0 8px 32px rgba(0,0,0,0.10)',
  }
};

// ── Primitives ──────────────────────────────────────────────
function Btn({ children, variant = 'primary', size = 'md', onClick, disabled, fullWidth, icon }) {
  const base = {
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    gap: '8px', fontFamily: DS.font, fontWeight: 600, border: 'none',
    cursor: disabled ? 'not-allowed' : 'pointer', transition: 'all 0.15s ease',
    opacity: disabled ? 0.5 : 1, width: fullWidth ? '100%' : 'auto',
    borderRadius: DS.radius.full, letterSpacing: '-0.01em',
  };
  const sizes = {
    sm: { padding: '7px 16px', fontSize: '13px' },
    md: { padding: '11px 22px', fontSize: '14px' },
    lg: { padding: '14px 28px', fontSize: '15px' },
  };
  const variants = {
    primary: { background: DS.colors.primary, color: '#fff', boxShadow: '0 2px 12px rgba(0,200,83,0.35)' },
    dark: { background: DS.colors.brandDark, color: '#fff', boxShadow: '0 2px 12px rgba(13,61,31,0.25)' },
    outline: { background: 'transparent', color: DS.colors.brandDark, border: `1.5px solid ${DS.colors.border}` },
    ghost: { background: 'transparent', color: DS.colors.textMuted, border: 'none', boxShadow: 'none' },
    danger: { background: DS.colors.danger, color: '#fff' },
  };
  return (
    <button style={{ ...base, ...sizes[size], ...variants[variant] }} onClick={onClick} disabled={disabled}>
      {icon && <span style={{ display: 'flex', alignItems: 'center' }}>{icon}</span>}
      {children}
    </button>
  );
}

function Card({ children, style, onClick, hover }) {
  const [hovered, setHovered] = React.useState(false);
  return (
    <div
      style={{
        background: DS.colors.surface, borderRadius: DS.radius.lg,
        border: `1px solid ${DS.colors.border}`, boxShadow: hovered && hover ? DS.shadow.md : DS.shadow.sm,
        transition: 'all 0.15s ease', cursor: onClick ? 'pointer' : 'default',
        transform: hovered && hover ? 'translateY(-1px)' : 'none',
        ...style
      }}
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {children}
    </div>
  );
}

function Badge({ children, color = 'green' }) {
  const colors = {
    green: { bg: '#DCFCE7', text: '#166534' },
    amber: { bg: '#FEF3C7', text: '#92400E' },
    blue: { bg: '#DBEAFE', text: '#1E40AF' },
    red: { bg: '#FEE2E2', text: '#991B1B' },
    purple: { bg: '#EDE9FE', text: '#5B21B6' },
    slate: { bg: '#F1F5F9', text: '#475569' },
  };
  const c = colors[color] || colors.slate;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', padding: '3px 10px',
      borderRadius: DS.radius.full, fontSize: '11px', fontWeight: 700,
      fontFamily: DS.font, letterSpacing: '0.02em', textTransform: 'uppercase',
      background: c.bg, color: c.text,
    }}>{children}</span>
  );
}

function Input({ label, placeholder, type = 'text', value, onChange, hint, error, icon }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
      {label && <label style={{ fontSize: '13px', fontWeight: 600, color: DS.colors.text, fontFamily: DS.font }}>{label}</label>}
      <div style={{ position: 'relative' }}>
        {icon && <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: DS.colors.textSubtle }}>{icon}</span>}
        <input
          type={type} placeholder={placeholder} value={value} onChange={onChange}
          style={{
            width: '100%', padding: icon ? '11px 14px 11px 38px' : '11px 14px',
            fontSize: '14px', fontFamily: DS.font, fontWeight: 500,
            border: `1.5px solid ${error ? DS.colors.danger : DS.colors.border}`,
            borderRadius: DS.radius.md, outline: 'none', background: DS.colors.surface,
            color: DS.colors.text, transition: 'border 0.15s',
          }}
          onFocus={e => e.target.style.borderColor = DS.colors.primary}
          onBlur={e => e.target.style.borderColor = error ? DS.colors.danger : DS.colors.border}
        />
      </div>
      {hint && <span style={{ fontSize: '12px', color: DS.colors.textSubtle }}>{hint}</span>}
      {error && <span style={{ fontSize: '12px', color: DS.colors.danger }}>{error}</span>}
    </div>
  );
}

function Select({ label, value, onChange, options }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
      {label && <label style={{ fontSize: '13px', fontWeight: 600, color: DS.colors.text, fontFamily: DS.font }}>{label}</label>}
      <select value={value} onChange={onChange} style={{
        width: '100%', padding: '11px 14px', fontSize: '14px', fontFamily: DS.font,
        fontWeight: 500, border: `1.5px solid ${DS.colors.border}`,
        borderRadius: DS.radius.md, outline: 'none', background: DS.colors.surface,
        color: DS.colors.text, appearance: 'none',
        backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%23527A5A' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`,
        backgroundRepeat: 'no-repeat', backgroundPosition: 'right 14px center',
      }}
        onFocus={e => e.target.style.borderColor = DS.colors.primary}
        onBlur={e => e.target.style.borderColor = DS.colors.border}
      >
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}

function Textarea({ label, placeholder, value, onChange, rows = 4 }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
      {label && <label style={{ fontSize: '13px', fontWeight: 600, color: DS.colors.text, fontFamily: DS.font }}>{label}</label>}
      <textarea
        placeholder={placeholder} value={value} onChange={onChange} rows={rows}
        style={{
          width: '100%', padding: '11px 14px', fontSize: '14px', fontFamily: DS.font,
          fontWeight: 500, border: `1.5px solid ${DS.colors.border}`,
          borderRadius: DS.radius.md, outline: 'none', background: DS.colors.surface,
          color: DS.colors.text, resize: 'vertical', lineHeight: '1.6',
        }}
        onFocus={e => e.target.style.borderColor = DS.colors.primary}
        onBlur={e => e.target.style.borderColor = DS.colors.border}
      />
    </div>
  );
}

// Logo SVG component
function Logo({ size = 28, dark = false }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
      <svg width={size} height={size} viewBox="0 0 40 40" fill="none">
        <rect width="40" height="40" rx="10" fill={DS.colors.brandDark} />
        <path d="M8 20.5L16.5 29L32 12" stroke={DS.colors.primary} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
        <circle cx="13" cy="24" r="3" fill={DS.colors.primary} opacity="0.4"/>
      </svg>
      <span style={{
        fontFamily: DS.font, fontWeight: 800, fontSize: size * 0.6,
        color: dark ? DS.colors.brandDark : DS.colors.text,
        letterSpacing: '-0.03em',
      }}>
        Amicus<span style={{ color: DS.colors.primary }}>Claims</span>
        <sup style={{ fontSize: '9px', fontWeight: 700, color: DS.colors.primary, marginLeft: '2px' }}>AI</sup>
      </span>
    </div>
  );
}

// Status badge mapping
function StatusBadge({ status }) {
  const map = {
    draft: { label: 'Draft', color: 'amber' },
    submitted: { label: 'Submitted', color: 'blue' },
    in_review: { label: 'In Review', color: 'purple' },
    resolved: { label: 'Resolved', color: 'green' },
    rejected: { label: 'Rejected', color: 'red' },
  };
  const s = map[status] || { label: status, color: 'slate' };
  return <Badge color={s.color}>{s.label}</Badge>;
}

// Progress stepper
function Stepper({ steps, current }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0' }}>
      {steps.map((step, i) => (
        <React.Fragment key={i}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
            <div style={{
              width: '28px', height: '28px', borderRadius: '50%', display: 'flex',
              alignItems: 'center', justifyContent: 'center', fontFamily: DS.font,
              fontWeight: 700, fontSize: '12px',
              background: i < current ? DS.colors.primary : i === current ? DS.colors.brandDark : DS.colors.border,
              color: i <= current ? '#fff' : DS.colors.textSubtle,
              transition: 'all 0.2s',
            }}>
              {i < current ? '✓' : i + 1}
            </div>
            <span style={{ fontSize: '10px', fontWeight: 600, color: i <= current ? DS.colors.brandDark : DS.colors.textSubtle, whiteSpace: 'nowrap', fontFamily: DS.font }}>{step}</span>
          </div>
          {i < steps.length - 1 && (
            <div style={{ flex: 1, height: '2px', background: i < current ? DS.colors.primary : DS.colors.border, margin: '0 6px', marginBottom: '16px', transition: 'background 0.2s' }} />
          )}
        </React.Fragment>
      ))}
    </div>
  );
}

// Divider
function Divider() {
  return <div style={{ height: '1px', background: DS.colors.border, margin: '4px 0' }} />;
}

// Export to window
Object.assign(window, { DS, Btn, Card, Badge, Input, Select, Textarea, Logo, StatusBadge, Stepper, Divider });
