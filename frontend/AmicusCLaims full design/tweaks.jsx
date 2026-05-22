/* AmicusClaims Modern Monochrome — Tweaks panel
   Drives CSS variables to retune fonts & accents live. */

const {useEffect} = React;

// Font options — each has family, style, weight tuned to look balanced
const FONT_PRESETS = {
  newsreader:   {label:'Newsreader · italic',     family:"'Newsreader',Georgia,serif",          style:'italic', weight:400},
  source:       {label:'Source Serif · italic',   family:"'Source Serif 4',Georgia,serif",      style:'italic', weight:400},
  fraunces:     {label:'Fraunces · italic',       family:"'Fraunces',Georgia,serif",            style:'italic', weight:500},
  bricolage:    {label:'Bricolage · italic',      family:"'Bricolage Grotesque',sans-serif",    style:'italic', weight:500},
  geistbold:    {label:'Geist · bold (no italic)',family:"'Geist',sans-serif",                   style:'normal', weight:700},
  geistreg:     {label:'Geist · regular (no italic)',family:"'Geist',sans-serif",                style:'normal', weight:500},
};

const ACCENT_SWATCHES = ['#3BAA73','#00C853','#1B6B47','#0F3D2E','#2A6FDB','#D97757'];

function App(){
  const [t, setTweak] = window.useTweaks(window.__TWEAK_DEFAULTS);

  // Apply CSS vars whenever tweaks change
  useEffect(()=>{
    const root = document.documentElement;
    const preset = FONT_PRESETS[t.accentFont] || FONT_PRESETS.newsreader;
    root.style.setProperty('--serif', preset.family);
    root.style.setProperty('--serif-style', preset.style);
    root.style.setProperty('--serif-weight', String(preset.weight));
    root.style.setProperty('--accent', t.accent);
    // Re-derive the deep accent & soft tint from the chosen accent
    root.style.setProperty('--accent-deep', darken(t.accent, 0.32));
    root.style.setProperty('--accent-soft', hexToRgba(t.accent, 0.16));
  }, [t.accentFont, t.accent]);

  return (
    <window.TweaksPanel title="Tweaks">
      <window.TweakSection label="Italic accent font">
        <window.TweakSelect
          label="Family"
          value={t.accentFont}
          onChange={v=>setTweak('accentFont', v)}
          options={Object.entries(FONT_PRESETS).map(([k,v])=>({value:k,label:v.label}))}
        />
        <div style={{
          marginTop:6,padding:'18px 16px',borderRadius:10,
          background:'#0B1F17',color:'#fff',textAlign:'center',
          fontSize:34,lineHeight:1,letterSpacing:'-.03em',fontWeight:500}}>
          said <span data-accent-i style={{color:'#3BAA73'}}>no.</span>
        </div>
      </window.TweakSection>

      <window.TweakSection label="Accent colour">
        <window.TweakColor label="Brand" value={t.accent} options={ACCENT_SWATCHES}
          onChange={v=>setTweak('accent', v)} />
      </window.TweakSection>
    </window.TweaksPanel>
  );
}

// helpers
function hexToRgba(hex, alpha){
  const h = hex.replace('#','');
  const n = parseInt(h.length===3 ? h.split('').map(c=>c+c).join('') : h, 16);
  const r=(n>>16)&255, g=(n>>8)&255, b=n&255;
  return `rgba(${r},${g},${b},${alpha})`;
}
function darken(hex, amt){
  const h = hex.replace('#','');
  const n = parseInt(h.length===3 ? h.split('').map(c=>c+c).join('') : h, 16);
  let r=(n>>16)&255, g=(n>>8)&255, b=n&255;
  r = Math.max(0, Math.round(r*(1-amt)));
  g = Math.max(0, Math.round(g*(1-amt)));
  b = Math.max(0, Math.round(b*(1-amt)));
  return '#'+[r,g,b].map(v=>v.toString(16).padStart(2,'0')).join('');
}

ReactDOM.createRoot(document.getElementById('tweaks-root')).render(<App/>);
