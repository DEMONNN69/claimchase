import { useState } from "react";
import { ArrowRight, Menu, X } from "lucide-react";
import { useNavigate, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { BrandLogo } from "@/components/BrandLogo";

function Ai({ children, hero }: { children: React.ReactNode; hero?: boolean }) {
  return (
    <span
      className="text-[#3baa73] italic"
      style={{
        fontFamily: "'Newsreader', Georgia, serif",
        fontWeight: 400,
        letterSpacing: "-0.04em",
        fontSize: hero ? "1.15em" : undefined,
      }}
    >
      {children}
    </span>
  );
}

function Eyebrow({ children, light }: { children: React.ReactNode; light?: boolean }) {
  return (
    <div className={`font-mono text-[11px] tracking-[0.16em] uppercase font-semibold ${light ? "text-white/45" : "text-[#1b6b47]"}`}>
      {children}
    </div>
  );
}

function SectionHeader({ eyebrow, h2, accent, desc }: { eyebrow: string; h2: string; accent: string; desc?: string }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.4fr] gap-10 lg:gap-16 items-start mb-12 lg:mb-16">
      <div>
        <Eyebrow>{eyebrow}</Eyebrow>
        <h2 className="text-4xl md:text-5xl lg:text-[56px] tracking-[-0.03em] leading-[1.02] mt-3 font-bold">
          {h2} <Ai>{accent}</Ai>
        </h2>
      </div>
      {desc && (
        <div className="lg:pt-7">
          <p className="text-[#4a4a4a] text-base md:text-lg leading-relaxed">{desc}</p>
        </div>
      )}
    </div>
  );
}

export default function Landing() {
  const navigate = useNavigate();
  const { t, ready } = useTranslation("landing");
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!ready) return null;

  return (
    <div className="font-sans text-[#1a1a1a] bg-[#f9f9f7] antialiased w-full">

      {/* ── DARK HERO SECTION ── */}
      <div className="bg-[#0b1f17] text-white/85 relative overflow-hidden">
        {/* radial glow */}
        <div className="absolute inset-0 pointer-events-none [background:radial-gradient(ellipse_800px_600px_at_75%_20%,rgba(59,170,115,0.10),transparent_60%)]" />

        {/* NAV */}
        <nav className="sticky top-0 z-50 border-b border-white/10 bg-[#0b1f17]">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10 flex items-center justify-between h-[68px]">
            <BrandLogo size="lg" inverted />

            {/* desktop links */}
            <div className="hidden md:flex gap-6 lg:gap-8 text-sm text-white/60">
              {(["#how", "#features", "#faq"] as const).map((href, i) => {
                const labels = [t("nav.how_it_works"), t("nav.capabilities"), t("nav.faq")];
                return (
                  <a key={href} href={href} className="text-white/60 hover:text-white transition-colors no-underline">
                    {labels[i]}
                  </a>
                );
              })}
            </div>

            {/* desktop actions */}
            <div className="hidden md:flex items-center gap-4 text-sm">
              <LanguageSwitcher variant="compact" />
              <Link to="/login" className="text-white/60 hover:text-white no-underline transition-colors">{t("nav.login")}</Link>
              <button onClick={() => navigate("/login")}
                className="bg-[#3baa73] text-white rounded-lg px-4 py-2.5 text-sm font-semibold cursor-pointer inline-flex items-center gap-2 hover:bg-[#2d8f5e] transition-colors">
                {t("nav.start_claim")} <ArrowRight size={13} />
              </button>
            </div>

            {/* mobile hamburger */}
            <button className="md:hidden p-2 text-white" onClick={() => setMobileOpen(v => !v)}>
              {mobileOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>

          {/* mobile menu */}
          {mobileOpen && (
            <div className="md:hidden bg-[#0f2a1e] border-t border-white/10 px-5 py-4 flex flex-col gap-4">
              {(["#how", "#features", "#faq"] as const).map((href, i) => {
                const labels = [t("nav.how_it_works"), t("nav.capabilities"), t("nav.faq")];
                return (
                  <a key={href} href={href} onClick={() => setMobileOpen(false)}
                    className="text-white/70 hover:text-white text-sm no-underline py-1 transition-colors">
                    {labels[i]}
                  </a>
                );
              })}
              <div className="flex items-center gap-3 pt-2 border-t border-white/10">
                <LanguageSwitcher variant="compact" />
                <Link to="/login" className="text-sm text-white/60 hover:text-white no-underline">{t("nav.login")}</Link>
                <button onClick={() => navigate("/login")}
                  className="ml-auto bg-[#3baa73] text-white rounded-lg px-4 py-2 text-sm font-semibold inline-flex items-center gap-2">
                  {t("nav.start_claim")} <ArrowRight size={13} />
                </button>
              </div>
            </div>
          )}
        </nav>

        {/* HERO */}
        <header className="pt-16 pb-12 md:pt-24 md:pb-16 lg:pt-[120px] lg:pb-20 relative">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10">
            {/* badge row */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-10 lg:mb-16 font-mono text-[11px] tracking-[0.14em] uppercase text-white/45">
              <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-white/16 text-white bg-white/4">
                <span className="w-1.5 h-1.5 rounded-full bg-[#3baa73] shadow-[0_0_0_4px_rgba(59,170,115,0.18)] inline-block flex-shrink-0" />
                {t("hero.badge")}
              </span>
              <span className="hidden sm:block">{t("hero.badge_sub")}</span>
            </div>

            <h1 className="text-[clamp(48px,9vw,120px)] leading-[0.96] tracking-[-0.045em] font-bold mb-6 text-white max-w-[1100px]">
              {t("hero.title_line1")} <Ai hero>{t("hero.title_no")}</Ai><br />
              {t("hero.title_line2")} <Ai hero>{t("hero.title_grievance")}</Ai>
            </h1>

            <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-8 lg:gap-16 items-end pt-8 lg:pt-12 border-t border-white/10">
              <p className="text-base md:text-lg lg:text-xl leading-relaxed text-white/85 font-light max-w-[560px]">
                {t("hero.subtitle")}
              </p>
              <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center sm:justify-end">
                <span className="text-white/45 font-mono text-[11px] tracking-[0.12em] uppercase sm:mr-2">{t("hero.free_draft")}</span>
                <div className="flex gap-3">
                  <button onClick={() => navigate("/login")}
                    className="bg-transparent text-white border border-white/25 rounded-lg px-4 py-2.5 text-sm font-medium cursor-pointer hover:bg-white/8 transition-colors">
                    {t("hero.watch_demo")}
                  </button>
                  <button onClick={() => navigate("/login")}
                    className="bg-white text-[#0b1f17] rounded-lg px-4 py-2.5 text-sm font-semibold cursor-pointer inline-flex items-center gap-2 hover:bg-white/90 transition-colors">
                    {t("nav.start_claim")} <ArrowRight size={13} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* INSURER LOGOS ROW */}
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10 py-6 lg:py-9 border-t border-white/8 flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-10 font-mono text-[11px] tracking-[0.14em] uppercase text-white/45">
          <span className="text-white/90 whitespace-nowrap">{t("insurers.label")}</span>
          <div className="flex flex-wrap gap-4 sm:gap-8 lg:gap-12">
            {["STAR HEALTH", "HDFC ERGO", "NIVA BUPA", "ICICI LOMBARD", "CARE", "TATA AIG"].map(n => (
              <span key={n} className="opacity-65">{n}</span>
            ))}
          </div>
        </div>
      </div>

      {/* ── PRODUCT MOCKUP ── */}
      <section className="pb-16 md:pb-24">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10 -mt-10 relative z-[2]">
          <div className="bg-[#0f2a1e] border border-white/10 rounded-[18px] p-3 shadow-[0_60px_120px_-40px_rgba(0,0,0,0.5)] overflow-hidden">
            {/* browser chrome */}
            <div className="flex items-center justify-between px-2 pb-3 pt-1.5">
              <div className="flex gap-1.5">
                {[0, 1, 2].map(i => <span key={i} className="w-2.5 h-2.5 rounded-full bg-white/16 inline-block" />)}
              </div>
              <span className="font-mono text-[11px] text-white/45 tracking-[0.06em] hidden sm:block">app.amicusclaims.ai / claims / 2148</span>
              <div className="w-10" />
            </div>

            {/* mock UI — 3-col on lg, 1-col on mobile */}
            <div className="bg-white text-[#1a1a1a] rounded-[10px] overflow-hidden grid grid-cols-1 lg:grid-cols-[200px_1fr_280px] min-h-[300px] lg:min-h-[480px]">
              {/* sidebar — hidden on mobile */}
              <div className="hidden lg:block bg-[#f2f2ef] p-4 border-r border-[#ebebea] text-[13px]">
                <div className="font-mono text-[10px] tracking-[0.14em] uppercase text-[#8a8a80] mx-2 mb-2 font-semibold">{t("mockup.my_claims")}</div>
                {(Array.isArray(t("mockup.sidebar_items", { returnObjects: true })) ? t("mockup.sidebar_items", { returnObjects: true }) as string[] : []).map((label, idx) => (
                  <div key={label} className={`px-2.5 py-2 rounded-md flex justify-between items-center mb-0.5 text-xs
                    ${idx === 0 ? "bg-white text-[#1a1a1a] shadow-sm" : "text-[#4a4a4a]"}`}>
                    <span className="truncate">{label}</span>
                    {idx === 0 && <span className="ml-1 bg-[#e6f4ed] text-[#1b6b47] text-[10px] px-1.5 py-0.5 rounded font-mono font-semibold whitespace-nowrap">{t("mockup.status_draft")}</span>}
                  </div>
                ))}
                <div className="font-mono text-[10px] tracking-[0.14em] uppercase text-[#8a8a80] mx-2 mt-4 mb-2 font-semibold">{t("mockup.workspace")}</div>
                {["Documents", "Messages", "Panel experts", "Settings"].map(i => (
                  <div key={i} className="px-2.5 py-2 text-[#4a4a4a] text-xs mb-0.5">{i}</div>
                ))}
              </div>

              {/* main panel */}
              <div className="p-5 lg:p-8">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                  <div>
                    <div className="font-mono text-[11px] text-[#8a8a80] tracking-[0.08em] uppercase">Health · Star Health · STAR-FHO-1182</div>
                    <h3 className="text-lg lg:text-[26px] tracking-tight font-semibold mt-0.5">Cataract surgery — pre-auth denied</h3>
                  </div>
                  <button className="bg-[#0b1f17] text-white rounded-lg px-3 py-2 text-xs font-semibold inline-flex items-center gap-1.5 self-start sm:self-auto whitespace-nowrap">
                    {t("mockup.send_to_insurer")} <ArrowRight size={12} />
                  </button>
                </div>
                <div className="flex flex-wrap gap-2 mb-4">
                  {([
                    [t("mockup.status_draft"), "bg-[#e6f4ed] text-[#1b6b47]"],
                    [t("mockup.status_doctor"), "bg-[#f2f2ef] text-[#4a4a4a]"],
                    [t("mockup.status_awaiting"), "bg-[#FBE5C7] text-[#8A4A1A]"],
                  ] as [string, string][]).map(([l, cls]) => (
                    <span key={l} className={`${cls} px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold`}>{l}</span>
                  ))}
                </div>
                <div className="bg-[#f2f2ef] border border-[#ebebea] rounded-lg p-4 text-[13px] text-[#4a4a4a] leading-relaxed max-h-[240px] lg:max-h-[300px] overflow-hidden relative">
                  <p className="mb-2"><strong>To · The Grievance Redressal Officer, Star Health and Allied Insurance Co. Ltd.</strong></p>
                  <p className="mb-2">Sub: Formal grievance regarding wrongful denial of pre-authorisation, policy no. STAR-FHO-1182, claim ref. STAR-RJ-441923.</p>
                  <p className="mb-2">On 12 May 2026, your office issued a rejection of pre-authorisation for a medically necessary phacoemulsification procedure scheduled at Apollo Hospital, Bengaluru.</p>
                  <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-b from-transparent to-[#f2f2ef]" />
                </div>
              </div>

              {/* right panel — hidden on mobile */}
              <div className="hidden lg:block p-6 border-l border-[#ebebea] bg-[#f2f2ef] text-[13px]">
                <div className="font-mono text-[10px] tracking-[0.14em] uppercase text-[#8a8a80] font-semibold mb-3.5">{t("mockup.panel_review")}</div>
                {[
                  { name: "Dr. Ramya Menon", role: "PANEL · OPHTHALMOLOGY", note: "Clinically indicated, not elective. Attach BCVA chart from OP notes p.3.", grad: "linear-gradient(135deg,#c5d5cc,#7b9a8b)" },
                  { name: "Adv. Pranav Sharma", role: "PANEL · INSURANCE LAW", note: "Cite Clause 4.3 + IRDAI circular 2020/HLT/12.", grad: "linear-gradient(135deg,#c5d5cc,#7b9a8b)" },
                  { name: "Auto-checks", role: "PLATFORM", note: "3 of 4 cited clauses verified. 1 missing reference flagged.", grad: "linear-gradient(135deg,#b6d7c6,#3baa73)" },
                ].map(ev => (
                  <div key={ev.name} className="flex gap-2.5 py-2.5 border-t border-[#ebebea]">
                    <div className="w-7 h-7 rounded-full flex-shrink-0" style={{ background: ev.grad }} />
                    <div>
                      <div className="font-semibold text-[13px]">{ev.name}</div>
                      <div className="font-mono text-[10px] tracking-[0.06em] text-[#8a8a80] uppercase">{ev.role}</div>
                      <div className="mt-1.5 text-[#4a4a4a] text-xs leading-relaxed">{ev.note}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── STATS ── */}
      <section className="py-16 md:py-24 lg:py-[120px] border-b border-[#e0e0da]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10 lg:mb-14">
            <div>
              <Eyebrow>{t("stats.eyebrow")}</Eyebrow>
              <h2 className="text-3xl md:text-4xl lg:text-5xl tracking-[-0.025em] leading-[1.05] mt-2.5 max-w-[600px] font-bold">
                {t("stats.h2_line1")} <Ai>{t("stats.h2_accent")}</Ai>
              </h2>
            </div>
            <p className="text-[#8a8a80] max-w-[360px] font-mono text-[11px] tracking-[0.06em] uppercase leading-[1.7] lg:text-right">
              {t("stats.footnote")}
            </p>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 border-t border-[#e0e0da]">
            {(["structured", "pursuit", "response", "rating"] as const).map((key, i) => (
              <div key={key} className={`pt-8 pb-2 pr-4 lg:pr-7 ${i < 3 ? "border-r border-[#ebebea]" : ""} ${i > 0 ? "pl-4 lg:pl-7" : ""}`}>
                <div className="font-mono text-[11px] tracking-[0.14em] uppercase text-[#8a8a80]">{t(`stats.items.${key}.label`)}</div>
                <div className="text-5xl md:text-6xl lg:text-[72px] leading-none tracking-[-0.035em] font-bold my-3">
                  {t(`stats.items.${key}.num`)}<Ai>{t(`stats.items.${key}.unit`)}</Ai>
                </div>
                <div className="text-[#4a4a4a] text-sm">{t(`stats.items.${key}.desc`)}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section id="how" className="py-16 md:py-24 lg:py-[120px] bg-[#f2f2ef]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10">
          <SectionHeader
            eyebrow={t("how.eyebrow")}
            h2={t("how.h2_line1")}
            accent={t("how.h2_accent")}
            desc={t("how.desc")}
          />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-5">
            {(["intake", "draft", "escalate"] as const).map((step, idx) => (
              <div key={step} className="bg-white border border-[#e0e0da] rounded-[18px] p-6 lg:p-8 min-h-[280px] lg:min-h-[340px] flex flex-col relative overflow-hidden">
                <div className="absolute right-3.5 -top-2 italic text-[120px] text-[#1b6b47]/10 leading-none select-none font-bold">0{idx + 1}</div>
                <div className="font-mono text-[11px] tracking-[0.16em] text-[#1b6b47] uppercase mb-5 font-semibold">{t(`how.steps.${step}.num`)}</div>
                <h3 className="text-2xl lg:text-[30px] tracking-[-0.025em] leading-[1.05] mb-3 font-bold">
                  {t(`how.steps.${step}.h3_line`)} <Ai>{t(`how.steps.${step}.h3_accent`)}</Ai>
                </h3>
                <p className="text-[#4a4a4a] text-sm lg:text-[15px] mb-5">{t(`how.steps.${step}.p`)}</p>
                <div className="mt-auto border-t border-[#ebebea] pt-3.5 flex justify-between font-mono text-[11px] tracking-[0.06em] text-[#8a8a80]">
                  <span>{t(`how.steps.${step}.m1`)}</span><span>{t(`how.steps.${step}.m2`)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CAPABILITIES ── */}
      <section id="features" className="py-16 md:py-24 lg:py-[120px] bg-[#f9f9f7]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10">
          <SectionHeader
            eyebrow={t("capabilities.eyebrow")}
            h2={t("capabilities.h2_line1")}
            accent={t("capabilities.h2_accent")}
            desc={t("capabilities.desc")}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-px bg-[#e0e0da] border border-[#e0e0da] rounded-2xl overflow-hidden">
            {(["drafting", "doctor", "advocate", "vault", "deadlines", "ombudsman"] as const).map(key => (
              <div key={key} className="bg-[#f9f9f7] p-6 lg:p-8 min-h-[200px] lg:min-h-[240px] flex flex-col">
                <div className="w-9 h-9 rounded-[10px] bg-[#f2f2ef] grid place-items-center text-[#1b6b47] text-base mb-5 border border-[#ebebea] flex-shrink-0">
                  {t(`capabilities.items.${key}.ic`)}
                </div>
                <h4 className="text-lg lg:text-xl font-semibold tracking-[-0.01em] mb-2">{t(`capabilities.items.${key}.h`)}</h4>
                <p className="text-[#4a4a4a] text-sm leading-relaxed">{t(`capabilities.items.${key}.p`)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── COMPARE ── */}
      <section className="py-16 md:py-24 lg:py-[120px] bg-[#f2f2ef]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10">
          <SectionHeader
            eyebrow={t("compare.eyebrow")}
            h2={t("compare.h2_line1")}
            accent={t("compare.h2_accent")}
            desc={t("compare.desc")}
          />
          <div className="border border-[#e0e0da] rounded-[18px] overflow-hidden bg-white overflow-x-auto">
            <table className="w-full border-collapse text-sm min-w-[600px]">
              <thead>
                <tr>
                  <th className="px-4 md:px-6 py-4 text-left font-mono text-[11px] tracking-[0.14em] uppercase text-[#8a8a80] font-semibold border-b border-[#e0e0da] bg-[#f2f2ef] w-[22%]">&nbsp;</th>
                  <th className="px-4 md:px-6 py-4 text-left font-mono text-[11px] tracking-[0.14em] uppercase text-[#8a8a80] font-semibold border-b border-[#e0e0da] bg-[#f2f2ef]">{t("compare.col_diy")}</th>
                  <th className="px-4 md:px-6 py-4 text-left font-mono text-[11px] tracking-[0.14em] uppercase text-[#8a8a80] font-semibold border-b border-[#e0e0da] bg-[#f2f2ef]">{t("compare.col_lawyer")}</th>
                  <th className="px-4 md:px-6 py-4 text-left font-mono text-[11px] tracking-[0.14em] uppercase text-white font-semibold border-b border-[#e0e0da] bg-[#0b1f17]">{t("compare.col_amicus")}</th>
                </tr>
              </thead>
              <tbody>
                {(["time", "cost", "medical", "legal", "ombudsman", "audit", "guarantee"] as const).map(key => (
                  <tr key={key}>
                    <td className="px-4 md:px-6 py-4 text-[#8a8a80] font-mono text-xs tracking-[0.04em] uppercase border-b border-[#ebebea]">{t(`compare.rows.${key}.feat`)}</td>
                    <td className="px-4 md:px-6 py-4 border-b border-[#ebebea]">{t(`compare.rows.${key}.diy`)}</td>
                    <td className="px-4 md:px-6 py-4 border-b border-[#ebebea]">{t(`compare.rows.${key}.lawyer`)}</td>
                    <td className="px-4 md:px-6 py-4 border-b border-[#ebebea] bg-[#3baa73]/[0.06]">
                      {key !== "guarantee"
                        ? <><span className="text-[#3baa73]">●</span> <strong className="text-[#1b6b47]">{t(`compare.rows.${key}.us`)}</strong></>
                        : <strong className="text-[#1b6b47]">{t(`compare.rows.${key}.us`)}</strong>
                      }
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ── TESTIMONIALS ── */}
      <section className="py-16 md:py-24 lg:py-[120px] bg-[#f9f9f7]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10">
          <SectionHeader
            eyebrow={t("testimonials.eyebrow")}
            h2={t("testimonials.h2_line1")}
            accent={t("testimonials.h2_accent")}
            desc={t("testimonials.desc")}
          />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-5">
            {(["anita", "rohit", "priya"] as const).map((key, idx) => (
              <div key={key} className={`rounded-[18px] p-6 lg:p-8 flex flex-col gap-5 min-h-[240px] lg:min-h-[280px]
                ${idx === 0 ? "bg-[#0b1f17] text-white border border-[#0b1f17]" : "bg-[#f2f2ef] text-[#1a1a1a] border border-[#e0e0da]"}`}>
                <p className={`text-base lg:text-lg leading-[1.4] tracking-[-0.005em] ${idx === 0 ? "text-white" : "text-[#1a1a1a]"}`}>
                  {t(`testimonials.items.${key}.q`)}
                </p>
                <div className="flex items-center gap-3 mt-auto">
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#cfd9d3] to-[#9fb3a8] flex-shrink-0" />
                  <div>
                    <div className="text-sm font-semibold">{t(`testimonials.items.${key}.name`)}</div>
                    <div className={`text-xs font-mono tracking-[0.04em] ${idx === 0 ? "text-white/45" : "text-[#8a8a80]"}`}>
                      {t(`testimonials.items.${key}.role`)}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section id="faq" className="py-16 md:py-24 lg:py-[120px] bg-[#f9f9f7]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.4fr] gap-10 lg:gap-16">
            <div>
              <Eyebrow>{t("faq.eyebrow")}</Eyebrow>
              <h2 className="text-3xl md:text-4xl lg:text-[56px] tracking-[-0.03em] leading-[1.02] mt-3 mb-6 font-bold">
                {t("faq.h2_line1")} <Ai>{t("faq.h2_accent")}</Ai>
              </h2>
              <p className="text-[#4a4a4a] text-base max-w-[380px]">
                {t("faq.contact_text")} <strong className="text-[#1a1a1a]">hello@amicusclaims.ai</strong>
              </p>
            </div>
            <div className="border-t border-[#e0e0da]">
              {(["q1", "q2", "q3", "q4", "q5", "q6"] as const).map(key => (
                <details key={key} className="border-b border-[#e0e0da] py-5 lg:py-6 group">
                  <summary className="flex justify-between items-center cursor-pointer text-base lg:text-xl tracking-[-0.01em] font-semibold gap-6 list-none">
                    {t(`faq.items.${key}.q`)}
                    <span className="font-mono text-lg lg:text-xl text-[#1b6b47] flex-shrink-0">+</span>
                  </summary>
                  <p className="mt-3.5 text-[#4a4a4a] text-sm lg:text-[15px] max-w-[780px] leading-relaxed">{t(`faq.items.${key}.a`)}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── LEADERSHIP & ABOUT ── */}
      <section className="py-16 md:py-24 lg:py-[120px] bg-[#f2f2ef]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10">
          <div className="mb-10 lg:mb-16">
            <Eyebrow>{t("about.eyebrow")}</Eyebrow>
            <h2 className="text-3xl md:text-4xl lg:text-[56px] tracking-[-0.03em] leading-[1.02] mt-3 font-bold">
              {t("about.h2_line1")} <Ai>{t("about.h2_accent")}</Ai>
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-5 mb-4 lg:mb-5">
            {(["hemant", "sagar"] as const).map(key => (
              <div key={key} className="bg-white border border-[#e0e0da] rounded-[18px] p-6 lg:p-8">
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div>
                    <div className="text-lg lg:text-xl font-bold">{t(`about.people.${key}.name`)}</div>
                    <div className="text-[13px] text-[#1b6b47] font-semibold font-mono tracking-[0.06em] uppercase mt-1">{t(`about.people.${key}.title`)}</div>
                  </div>
                  <div className="w-10 h-10 lg:w-11 lg:h-11 rounded-full bg-[#e6f4ed] flex items-center justify-center text-[#1b6b47] font-bold flex-shrink-0 text-sm">
                    {t(`about.people.${key}.name`).split(" ").map((w: string) => w[0]).slice(0, 2).join("")}
                  </div>
                </div>
                <p className="text-sm leading-[1.65] text-[#4a4a4a]">{t(`about.people.${key}.desc`)}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-5">
            <div className="bg-white border border-[#e0e0da] rounded-[18px] p-6 lg:p-8">
              <div className="font-mono text-[11px] tracking-[0.14em] uppercase text-[#1b6b47] font-semibold mb-4">{t("about.experts_label")}</div>
              <p className="text-sm text-[#4a4a4a] mb-4 leading-[1.65]">{t("about.experts_desc")}</p>
              <div className="flex flex-wrap gap-2">
                {(Array.isArray(t("about.tags", { returnObjects: true })) ? t("about.tags", { returnObjects: true }) as string[] : []).map(tag => (
                  <span key={tag} className="bg-[#f2f2ef] text-[#4a4a4a] px-3 py-1 rounded-full text-xs font-mono font-semibold">{tag}</span>
                ))}
              </div>
            </div>
            <div className="bg-white border border-[#e0e0da] rounded-[18px] p-6 lg:p-8">
              <div className="font-mono text-[11px] tracking-[0.14em] uppercase text-[#1b6b47] font-semibold mb-4">{t("about.tech_label")}</div>
              <p className="text-sm text-[#4a4a4a] leading-[1.65] mb-5">{t("about.tech_desc")}</p>
              <div className="grid grid-cols-3 gap-3">
                {[["9+", "Years"], ["AI", "Powered"], ["24/7", "Platform"]].map(([v, l]) => (
                  <div key={l} className="rounded-xl bg-[#f2f2ef] border border-[#e0e0da] p-3 text-center">
                    <div className="text-lg lg:text-xl font-bold">{v}</div>
                    <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#8a8a80]">{l}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── END CTA ── */}
      <section className="pb-12 md:pb-16 lg:pb-20 bg-[#f9f9f7]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10">
          <div className="bg-[#0b1f17] text-white/85 rounded-2xl lg:rounded-[24px] px-6 py-12 md:px-12 md:py-16 lg:px-20 lg:py-24 relative overflow-hidden">
            <div className="absolute inset-0 pointer-events-none [background:radial-gradient(ellipse_700px_500px_at_80%_30%,rgba(59,170,115,0.14),transparent_60%)]" />
            <div className="relative grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-10 lg:gap-16 items-end">
              <div>
                <Eyebrow light>{t("cta.eyebrow")}</Eyebrow>
                <h2 className="text-4xl md:text-5xl lg:text-[clamp(48px,6vw,88px)] leading-[0.96] tracking-[-0.04em] mt-4 text-white font-bold">
                  {t("cta.h2_line1")} <Ai>{t("cta.h2_accent1")}</Ai><br />
                  {t("cta.h2_line2")} <Ai>{t("cta.h2_accent2")}</Ai>
                </h2>
              </div>
              <div>
                <p className="text-white/85 mb-6 text-base md:text-[17px] leading-relaxed max-w-[380px] italic">
                  {t("cta.desc")}
                </p>
                <div className="flex flex-col sm:flex-row gap-3">
                  <button onClick={() => navigate("/login")}
                    className="bg-white text-[#0b1f17] rounded-lg px-5 py-3 text-sm font-bold cursor-pointer inline-flex items-center gap-2 hover:bg-white/90 transition-colors">
                    {t("cta.start_claim")} <ArrowRight size={13} />
                  </button>
                  <button className="bg-transparent text-white border border-white/25 rounded-lg px-5 py-3 text-sm font-medium cursor-pointer hover:bg-white/8 transition-colors">
                    {t("cta.read_sample")}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── LEGAL / TRANSPARENCY ── */}
      <section className="py-12 md:py-16 lg:py-20 bg-[#f2f2ef] border-t border-[#e0e0da]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-12">
            <div>
              <div className="font-mono text-[11px] tracking-[0.14em] uppercase text-[#1b6b47] font-semibold mb-3">{t("legal.google_title")}</div>
              <p className="text-[13px] text-[#4a4a4a] leading-[1.65]">
                {t("legal.google_body")}{" "}
                <a href="https://amicusclaims.ai/privacy-policy.html" className="text-[#1b6b47]">{t("legal.privacy_link")}</a>
              </p>
            </div>
            <div>
              <div className="font-mono text-[11px] tracking-[0.14em] uppercase text-[#1b6b47] font-semibold mb-3">{t("legal.ai_title")}</div>
              <p className="text-[13px] text-[#4a4a4a] leading-[1.65]">{t("legal.ai_body")}</p>
            </div>
            <div className="bg-[#FBE5C7] rounded-[14px] p-5 lg:p-6">
              <div className="font-mono text-[11px] tracking-[0.14em] uppercase text-[#8A4A1A] font-semibold mb-3">{t("legal.notice_title")}</div>
              <p className="text-[13px] text-[#8A4A1A] leading-[1.65]">{t("legal.notice_body")}</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="bg-[#0b1f17] text-white/45 py-12 md:py-16 lg:py-[60px]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10">
          <div className="grid grid-cols-2 md:grid-cols-[1.6fr_1fr_1fr_1fr_1fr] gap-8 lg:gap-10">
            <div className="col-span-2 md:col-span-1">
              <BrandLogo size="md" />
              <p className="text-white/85 text-sm max-w-[300px] leading-relaxed mt-3.5 mb-4">
                {t("footer.brand_desc")}
              </p>
              <span className="font-mono text-[11px] tracking-[0.10em] uppercase text-white/45">{t("footer.contact")}</span>
            </div>
            {(["product", "resources", "company", "legal_col"] as const).map(colKey => (
              <div key={colKey}>
                <div className="font-mono text-[11px] tracking-[0.14em] uppercase text-white mb-3.5 font-semibold">{t(`footer.cols.${colKey}`)}</div>
                <ul className="list-none p-0 m-0 flex flex-col gap-2.5 text-sm">
                  {(Array.isArray(t(`footer.links.${colKey}`, { returnObjects: true })) ? t(`footer.links.${colKey}`, { returnObjects: true }) as string[] : []).map(l => (
                    <li key={l}><a href="#" className="text-white/45 hover:text-white/75 no-underline transition-colors">{l}</a></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="mt-10 lg:mt-12 pt-6 border-t border-white/8 flex flex-col sm:flex-row justify-between gap-3 text-xs font-mono tracking-[0.04em]">
            <span>{t("footer.copyright")}</span>
            <span className="text-white/35">{t("footer.disclaimer")}</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
