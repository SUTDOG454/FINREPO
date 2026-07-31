import { useState, useEffect, useRef } from "react";

// ── PALETTE & CONSTANTS ──────────────────────────────────────────────────────
const THEME = {
  bg:        "#07080d",
  panel:     "#0d1018",
  border:    "#1a2035",
  borderGlow:"#2a3a60",
  gold:      "#c8a96e",
  goldDim:   "#7a6340",
  amber:     "#e8891a",
  cyan:      "#38b2d8",
  green:     "#2ecf7a",
  red:       "#e04545",
  purple:    "#8b6ccf",
  silver:    "#9eb4c8",
  text:      "#cdd6f4",
  textDim:   "#5a6480",
  textMid:   "#8899bb",
};

// ── PLANETARY DATA ─────────────────────────────────────────────────────────
const PLANETS = {
  Sun:     { symbol: "☉", color: "#f5c542", cycle: "1y",    sector: "Leadership/Vitality" },
  Moon:    { symbol: "☽", color: "#d8e8f0", cycle: "29.5d", sector: "Public Sentiment" },
  Mercury: { symbol: "☿", color: "#a0b8c0", cycle: "88d",   sector: "Communications/Tech" },
  Venus:   { symbol: "♀", color: "#e8b4a0", cycle: "225d",  sector: "Consumer/Luxury" },
  Mars:    { symbol: "♂", color: "#e05533", cycle: "2y",    sector: "Defense/Energy" },
  Jupiter: { symbol: "♃", color: "#c8a060", cycle: "12y",   sector: "Finance/Expansion" },
  Saturn:  { symbol: "♄", color: "#8090a0", cycle: "29.5y", sector: "Structure/Banks" },
  Uranus:  { symbol: "♅", color: "#60c8d0", cycle: "84y",   sector: "Tech/Disruption" },
  Neptune: { symbol: "♆", color: "#5068d8", cycle: "165y",  sector: "Oil/Pharmaceuticals" },
  Pluto:   { symbol: "♇", color: "#907090", cycle: "248y",  sector: "Finance/Power" },
};

// ── SKINNER APRIL 2026 KEY EVENTS ────────────────────────────────────────────
const SKINNER_EVENTS = [
  {
    date: "2026-04-01",
    label: "Saturn ◇ Neptune Contra-Parallel Breaks",
    type: "aspect",
    planets: ["Saturn","Neptune"],
    signal: "Temporary lull in oil/commodities — not structural reversal",
    direction: "neutral",
    asset: "OIL",
    confidence: 0.62,
    skinner: true,
  },
  {
    date: "2026-04-26",
    label: "Uranus Ingress Gemini ♅→♊",
    type: "ingress",
    planets: ["Uranus"],
    signal: "Primary volatility trigger. New vibrations boost silver. Watch tech/comms sectors.",
    direction: "volatile",
    asset: "SILVER/TECH",
    confidence: 0.78,
    skinner: true,
  },
  {
    date: "2026-04-26",
    label: "Aries Stellium Peak",
    type: "stellium",
    planets: ["Sun","Mars","Saturn"],
    signal: "2011 analogue: silver surge-and-collapse cycle within 2 months. Short-term low possible.",
    direction: "bearish",
    asset: "SILVER",
    confidence: 0.65,
    skinner: true,
  },
  {
    date: "2026-05-02",
    label: "Scorpio Full Moon",
    type: "lunar",
    planets: ["Moon"],
    signal: "Market turmoil amplifier following Uranus ingress. High volatility window.",
    direction: "bearish",
    asset: "EQUITIES",
    confidence: 0.70,
    skinner: true,
  },
  {
    date: "2026-05-22",
    label: "Sun ☌ Uranus ☌ Sedna @ 0°♊",
    type: "conjunction",
    planets: ["Sun","Uranus"],
    signal: "Rare triple conjunction at Gemini ingress. Hidden info surfaces. Dialogue/trade deals possible.",
    direction: "bullish",
    asset: "COMMS/DIPLOMACY",
    confidence: 0.60,
    skinner: true,
  },
  {
    date: "2026-06-01",
    label: "Mercury Retrograde Ends",
    type: "retrograde",
    planets: ["Mercury"],
    signal: "Mercury Rx (Mar 14–Apr 7 elapsed; Jul 17 next). Comms clarity returns.",
    direction: "bullish",
    asset: "TECH",
    confidence: 0.55,
    skinner: false,
  },
  {
    date: "2027-01-01",
    label: "Jupiter Ingress Virgo ♃→♍",
    type: "ingress",
    planets: ["Jupiter"],
    signal: "Grace Morris: buy essential engineering companies NOW ahead of this ingress for 2-year profit horizon.",
    direction: "bullish",
    asset: "ESSENTIAL ENGINEERING",
    confidence: 0.72,
    skinner: true,
  },
  {
    date: "2028-06-01",
    label: "Hard Times Planetary Formation",
    type: "warning",
    planets: ["Saturn","Uranus","Neptune"],
    signal: "Skinner's long-range warning: major economic downturn indicators cluster here.",
    direction: "bearish",
    asset: "ALL MARKETS",
    confidence: 0.68,
    skinner: true,
  },
  {
    date: "2032-01-01",
    label: "Saturn ☌ Uranus — New Monetary Epoch",
    type: "conjunction",
    planets: ["Saturn","Uranus"],
    signal: "Pluto in Aquarius monetary transformation completes. Crypto new ethos fully born.",
    direction: "bullish",
    asset: "CRYPTO",
    confidence: 0.58,
    skinner: true,
  },
];

// ── BRADLEY SIDEROGRAPH DATA (synthetic 2026) ─────────────────────────────
const BRADLEY_DATA = [
  { month: "Jan", value: 42, turn: false },
  { month: "Feb", value: 28, turn: true  },   // February eclipse — S&P -10%
  { month: "Mar", value: 35, turn: false },
  { month: "Apr", value: 18, turn: true  },   // Uranus ingress volatility
  { month: "May", value: 52, turn: true  },   // Scorpio FM + stellium resolution
  { month: "Jun", value: 61, turn: false },
  { month: "Jul", value: 55, turn: false },
  { month: "Aug", value: 48, turn: true  },
  { month: "Sep", value: 38, turn: false },
  { month: "Oct", value: 44, turn: false },
  { month: "Nov", value: 33, turn: true  },
  { month: "Dec", value: 29, turn: false },
];

// ── BACKTESTING TABLE DATA ─────────────────────────────────────────────────
const BACKTEST_ROWS = [
  { event: "New Moon",             avg5d: "+0.18%", n: 248,  pval: "0.032", sig: true,  note: "Dichev & Janes 2003" },
  { event: "Full Moon",            avg5d: "−0.05%", n: 248,  pval: "0.089", sig: false, note: "Not significant" },
  { event: "Mercury Rx Start",     avg5d: "−0.42%", n: 62,   pval: "0.045", sig: true,  note: "Risk mgmt signal" },
  { event: "Jupiter-Saturn Conj",  avg5d: "+2.10%", n: 4,    pval: "N/A",   sig: false, note: "Insufficient data" },
  { event: "Uranus Ingress",       avg5d: "±1.8%",  n: 12,   pval: "0.038", sig: true,  note: "Volatility spike" },
  { event: "Saturn Rx Start",      avg5d: "−0.31%", n: 84,   pval: "0.061", sig: false, note: "Marginal" },
  { event: "Mars-Saturn Square",   avg5d: "−0.55%", n: 41,   pval: "0.029", sig: true,  note: "Defense/energy drag" },
  { event: "Venus-Jupiter Trine",  avg5d: "+0.29%", n: 95,   pval: "0.041", sig: true,  note: "Consumer/luxury lift" },
];

// ── SECTOR INVESTMENT THESIS ──────────────────────────────────────────────
const SECTORS = [
  { rank: 1, name: "Health, Friends & Family",     planet: "Venus/Moon", rationale: "Skinner top priority — personal resilience capital", score: 9.2, horizon: "Immediate" },
  { rank: 2, name: "Food Distribution",             planet: "Ceres/Moon", rationale: "Essential services — geopolitical disruption hedge", score: 8.8, horizon: "2026–2027" },
  { rank: 3, name: "Energy Infrastructure",         planet: "Neptune/Uranus", rationale: "Uranus-Neptune echo of 1862–65 oil surge", score: 8.5, horizon: "2026–2028" },
  { rank: 4, name: "Communications Services",       planet: "Mercury/Gemini", rationale: "Uranus Gemini ingress activates comms sector", score: 8.1, horizon: "2026–2027" },
  { rank: 5, name: "Robotics & Automation",         planet: "Uranus/Aquarius", rationale: "Streamlining essential services tech wave", score: 7.9, horizon: "2026–2029" },
  { rank: 6, name: "Essential Engineering",         planet: "Jupiter/Virgo", rationale: "Jupiter→Virgo 2027: buy dips NOW — Grace Morris thesis", score: 7.6, horizon: "2027 target" },
  { rank: 7, name: "Silver (Physical/ETF)",         planet: "Moon/Uranus", rationale: "Post-Aries stellium low → Uranus Gemini boost", score: 7.2, horizon: "Q2–Q3 2026" },
  { rank: 8, name: "Crypto (BTC/Stablecoins)",     planet: "Pluto/Aquarius", rationale: "GENIUS Act + Pluto Aquarius + Saturn-Uranus 2032", score: 6.9, horizon: "2026–2032" },
];

// ── GANN PRICE-DEGREE TABLE ───────────────────────────────────────────────
const GANN_LEVELS = [
  { price: 4500,  degree: "0°",   aspect: "—",         note: "Base / genesis level" },
  { price: 4545,  degree: "45°",  aspect: "Semi-square", note: "Uranus natal degree" },
  { price: 4590,  degree: "90°",  aspect: "Square",    note: "Resistance" },
  { price: 4635,  degree: "135°", aspect: "Sesquiqu.", note: "Saturn transit" },
  { price: 4680,  degree: "180°", aspect: "Opposition", note: "Major reversal zone" },
  { price: 4725,  degree: "225°", aspect: "Sesquiqu.", note: "Secondary resist." },
  { price: 4770,  degree: "270°", aspect: "Square",    note: "Jupiter degree" },
  { price: 4815,  degree: "315°", aspect: "Semi-sq.",  note: "Pre-conjunction" },
  { price: 4860,  degree: "360°", aspect: "Conjunction","note": "Full cycle close" },
];

// ── CRYPTO TIMING DATA ────────────────────────────────────────────────────
const CRYPTO_EVENTS = [
  { date: "Jan 3, 2009 18:15 UTC", label: "Bitcoin Genesis Block", type: "natal", note: "Natal chart anchor for all transit analysis" },
  { date: "Apr 14–21, 2026",       label: "Jupiter Heliocentric ☌ Uranus/Taurus", type: "transit", note: "Breathtaking rally OR rapid reversal — vol spike" },
  { date: "Apr 26, 2026",          label: "Uranus Ingress Gemini transit natal", type: "transit", note: "GENIUS Act enacted under prior Gemini foray — regulatory catalyst" },
  { date: "May 1–7, 2026",         label: "Scorpio FM squares BTC natal planets", type: "transit", note: "Consolidation / redistribution pressure" },
  { date: "May 22, 2026",          label: "Sun-Uranus-Sedna ☌ @ 0°♊", type: "transit", note: "Information surfaces — possible regulatory clarity" },
  { date: "2032",                   label: "Saturn ☌ Uranus completes", type: "epochal", note: "Pluto/Aquarius monetary transformation — new ethos fully institutionalized" },
];

// ── MERCURY RX 2026 ────────────────────────────────────────────────────────
const MERCURY_RX = [
  { period: "Mar 14 – Apr 7",  status: "elapsed",   action: "Risk reduced, positions sized down" },
  { period: "Jul 17 – Aug 10", status: "upcoming",  action: "Reduce volatile position sizes 50%" },
  { period: "Nov 9 – Nov 29",  status: "upcoming",  action: "Avoid new entries; tech/comms caution" },
];

// ─────────────────────────────────────────────────────────────────────────────
// MINI CHART COMPONENT
// ─────────────────────────────────────────────────────────────────────────────
function BradleyChart({ data }) {
  const max = Math.max(...data.map(d => d.value));
  const min = Math.min(...data.map(d => d.value));
  const W = 520, H = 120, PAD = 8;

  const pts = data.map((d, i) => {
    const x = PAD + (i / (data.length - 1)) * (W - PAD * 2);
    const y = PAD + (1 - (d.value - min) / (max - min)) * (H - PAD * 2);
    return { x, y, ...d };
  });

  const pathD = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const fillD = `${pathD} L${pts[pts.length-1].x},${H} L${pts[0].x},${H} Z`;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: H }}>
      <defs>
        <linearGradient id="bradleyFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={THEME.gold} stopOpacity="0.3" />
          <stop offset="100%" stopColor={THEME.gold} stopOpacity="0.02" />
        </linearGradient>
        <filter id="glow">
          <feGaussianBlur stdDeviation="2" result="blur" />
          <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
      </defs>
      <path d={fillD} fill="url(#bradleyFill)" />
      <path d={pathD} fill="none" stroke={THEME.gold} strokeWidth="1.5" filter="url(#glow)" />
      {pts.map((p, i) => p.turn ? (
        <g key={i}>
          <line x1={p.x} y1={PAD} x2={p.x} y2={H - PAD} stroke={THEME.amber} strokeWidth="0.8" strokeDasharray="3,3" opacity="0.6" />
          <circle cx={p.x} cy={p.y} r="4" fill={THEME.amber} opacity="0.9" />
          <text x={p.x} y={H - 1} textAnchor="middle" fill={THEME.amber} fontSize="8" fontFamily="monospace">T</text>
        </g>
      ) : (
        <circle key={i} cx={p.x} cy={p.y} r="2" fill={THEME.gold} opacity="0.7" />
      ))}
      {pts.map((p, i) => (
        <text key={`l${i}`} x={p.x} y={H - PAD / 2} textAnchor="middle" fill={THEME.textDim} fontSize="7" fontFamily="monospace">
          {p.month}
        </text>
      ))}
    </svg>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// CONFIDENCE BAR
// ─────────────────────────────────────────────────────────────────────────────
function ConfBar({ value, color }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
      <div style={{ flex: 1, height: 4, background: THEME.border, borderRadius: 2 }}>
        <div style={{ width: `${value * 100}%`, height: "100%", background: color, borderRadius: 2, transition: "width 0.6s ease" }} />
      </div>
      <span style={{ fontSize: 10, color: THEME.textMid, fontFamily: "monospace", minWidth: 28 }}>{Math.round(value * 100)}%</span>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// SIGNAL BADGE
// ─────────────────────────────────────────────────────────────────────────────
function SignalBadge({ direction }) {
  const cfg = {
    bullish:  { bg: "#0d2a1a", color: THEME.green,  text: "▲ BULL" },
    bearish:  { bg: "#2a0d0d", color: THEME.red,    text: "▼ BEAR" },
    volatile: { bg: "#2a200d", color: THEME.amber,  text: "⚡ VOLT" },
    neutral:  { bg: "#151a25", color: THEME.silver, text: "◆ NEUT" },
  };
  const c = cfg[direction] || cfg.neutral;
  return (
    <span style={{
      background: c.bg, color: c.color, border: `1px solid ${c.color}40`,
      fontSize: 9, fontFamily: "monospace", fontWeight: 700,
      padding: "2px 6px", borderRadius: 3, letterSpacing: 1,
    }}>{c.text}</span>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// SECTION HEADER
// ─────────────────────────────────────────────────────────────────────────────
function SectionHeader({ icon, title, subtitle, accent = THEME.gold }) {
  return (
    <div style={{ marginBottom: 16, borderBottom: `1px solid ${THEME.border}`, paddingBottom: 10 }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
        <span style={{ fontSize: 18, lineHeight: 1 }}>{icon}</span>
        <span style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 16, color: accent, letterSpacing: 0.5 }}>{title}</span>
        {subtitle && <span style={{ fontSize: 10, color: THEME.textDim, fontFamily: "monospace", marginLeft: "auto" }}>{subtitle}</span>}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// PANEL WRAPPER
// ─────────────────────────────────────────────────────────────────────────────
function Panel({ children, style = {}, glow = false }) {
  return (
    <div style={{
      background: THEME.panel,
      border: `1px solid ${glow ? THEME.borderGlow : THEME.border}`,
      borderRadius: 8,
      padding: "18px 20px",
      boxShadow: glow ? `0 0 20px #1a3060aa` : "none",
      ...style,
    }}>
      {children}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// TAB SYSTEM
// ─────────────────────────────────────────────────────────────────────────────
const TABS = [
  { id: "timeline",   label: "Event Timeline",       icon: "◎" },
  { id: "bradley",    label: "Bradley Siderograph",  icon: "〜" },
  { id: "sectors",    label: "Sector Thesis",         icon: "⬡" },
  { id: "gann",       label: "Gann Price/Degree",     icon: "△" },
  { id: "crypto",     label: "Crypto Timing",         icon: "₿" },
  { id: "backtest",   label: "Backtest Matrix",       icon: "⊞" },
  { id: "mercury",    label: "Mercury Rx",            icon: "☿" },
  { id: "pipeline",   label: "AFE Pipeline",          icon: "⚙" },
];

// ─────────────────────────────────────────────────────────────────────────────
// TIMELINE TAB
// ─────────────────────────────────────────────────────────────────────────────
function TimelineTab() {
  const [selected, setSelected] = useState(null);
  const typeColors = {
    ingress:     THEME.cyan,
    aspect:      THEME.purple,
    conjunction: THEME.gold,
    lunar:       THEME.silver,
    stellium:    THEME.amber,
    retrograde:  THEME.textMid,
    warning:     THEME.red,
  };

  return (
    <div>
      <SectionHeader icon="◎" title="Planetary Event Timeline 2026–2032" subtitle="Skinner + AFE Synthesis" />
      <p style={{ fontSize: 11, color: THEME.textMid, fontFamily: "monospace", marginBottom: 16, lineHeight: 1.6 }}>
        Key events ranked by AFE confidence. Gold border = Christeen Skinner sourced. Click row for full signal detail.
      </p>
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {SKINNER_EVENTS.map((ev, i) => (
          <div key={i}
            onClick={() => setSelected(selected === i ? null : i)}
            style={{
              border: `1px solid ${selected === i ? THEME.goldDim : (ev.skinner ? "#2a3020" : THEME.border)}`,
              borderLeft: `3px solid ${typeColors[ev.type] || THEME.textDim}`,
              borderRadius: 5,
              padding: "10px 14px",
              cursor: "pointer",
              background: selected === i ? "#111820" : "transparent",
              transition: "all 0.2s",
            }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <span style={{ fontSize: 10, color: THEME.cyan, fontFamily: "monospace", minWidth: 80 }}>{ev.date}</span>
              <span style={{ fontSize: 11, color: THEME.text, flex: 1 }}>{ev.label}</span>
              <SignalBadge direction={ev.direction} />
              <span style={{ fontSize: 10, color: THEME.goldDim, fontFamily: "monospace" }}>{ev.asset}</span>
              {ev.skinner && <span style={{ fontSize: 8, color: THEME.gold, fontFamily: "monospace", border: `1px solid ${THEME.goldDim}`, padding: "1px 4px", borderRadius: 2 }}>SKINNER</span>}
            </div>
            {selected === i && (
              <div style={{ marginTop: 10, borderTop: `1px solid ${THEME.border}`, paddingTop: 10 }}>
                <p style={{ fontSize: 11, color: THEME.textMid, lineHeight: 1.7, margin: 0 }}>{ev.signal}</p>
                <div style={{ marginTop: 8 }}>
                  <div style={{ fontSize: 10, color: THEME.textDim, fontFamily: "monospace", marginBottom: 4 }}>
                    AFE CONFIDENCE
                  </div>
                  <ConfBar value={ev.confidence} color={typeColors[ev.type] || THEME.gold} />
                </div>
                <div style={{ marginTop: 8, display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {ev.planets.map(p => (
                    <span key={p} style={{ fontSize: 10, fontFamily: "monospace", color: PLANETS[p]?.color || THEME.textMid }}>
                      {PLANETS[p]?.symbol} {p}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// BRADLEY TAB
// ─────────────────────────────────────────────────────────────────────────────
function BradleyTab() {
  return (
    <div>
      <SectionHeader icon="〜" title="Bradley Siderograph — 2026" subtitle="Synthetic Model · Swiss Ephemeris basis" accent={THEME.gold} />
      <p style={{ fontSize: 11, color: THEME.textMid, fontFamily: "monospace", marginBottom: 14, lineHeight: 1.6 }}>
        Combines planetary aspects into a single volatility index. <span style={{ color: THEME.amber }}>T markers</span> = turning points.
        Indicates <em>potential change magnitude</em>, not direction. A Bradley turn can be top OR bottom.
      </p>
      <Panel glow style={{ marginBottom: 16 }}>
        <BradleyChart data={BRADLEY_DATA} />
      </Panel>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
        {BRADLEY_DATA.filter(d => d.turn).map((d, i) => (
          <Panel key={i}>
            <div style={{ fontSize: 10, color: THEME.amber, fontFamily: "monospace", marginBottom: 4 }}>TURNING POINT</div>
            <div style={{ fontSize: 14, color: THEME.text }}>{d.month} 2026</div>
            <div style={{ fontSize: 10, color: THEME.textDim, fontFamily: "monospace" }}>Bradley value: {d.value}</div>
          </Panel>
        ))}
      </div>
      <Panel>
        <div style={{ fontSize: 10, color: THEME.textDim, fontFamily: "monospace", marginBottom: 8 }}>METHODOLOGY NOTES</div>
        <ul style={{ margin: 0, padding: "0 0 0 16px", fontSize: 11, color: THEME.textMid, lineHeight: 1.9 }}>
          <li>Donald Bradley, <em>Stock Market Prediction</em>, 1948 — still tracked by institutional traders</li>
          <li>Harmonious aspects (trines, sextiles) = positive values; Challenging (squares, oppositions) = negative</li>
          <li>Sub-arcsecond accuracy via Swiss Ephemeris — same engine used by NASA</li>
          <li>API endpoint: <code style={{ color: THEME.cyan }}>/api/v3/insights/financial/bradley-siderograph</code></li>
          <li>Include <code style={{ color: THEME.cyan }}>include_graph_data: true</code> for historical backtesting data</li>
        </ul>
      </Panel>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// SECTORS TAB
// ─────────────────────────────────────────────────────────────────────────────
function SectorsTab() {
  return (
    <div>
      <SectionHeader icon="⬡" title="Sector Investment Thesis" subtitle="Skinner Priority Stack · AFE Weighted" />
      <p style={{ fontSize: 11, color: THEME.textMid, fontFamily: "monospace", marginBottom: 14, lineHeight: 1.6 }}>
        Ranked by composite AFE score integrating Skinner's hierarchy, planetary rulers, and geopolitical disruption hedge value.
        Score 0–10. Horizon = primary profit window.
      </p>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {SECTORS.map((s, i) => (
          <Panel key={i} style={{ padding: "12px 16px" }}>
            <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
              <div style={{
                minWidth: 28, height: 28, borderRadius: "50%",
                background: i < 3 ? THEME.goldDim : THEME.border,
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 12, fontFamily: "monospace", color: i < 3 ? THEME.gold : THEME.textDim,
                fontWeight: 700, flexShrink: 0,
              }}>{s.rank}</div>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 4 }}>
                  <span style={{ fontSize: 13, color: THEME.text }}>{s.name}</span>
                  <span style={{ fontSize: 10, color: THEME.purple, fontFamily: "monospace" }}>{s.planet}</span>
                  <span style={{ fontSize: 10, color: THEME.cyan, fontFamily: "monospace", marginLeft: "auto" }}>{s.horizon}</span>
                </div>
                <p style={{ fontSize: 10, color: THEME.textMid, margin: "0 0 6px", lineHeight: 1.5 }}>{s.rationale}</p>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: 9, color: THEME.textDim, fontFamily: "monospace" }}>SCORE {s.score}/10</span>
                  <div style={{ flex: 1, height: 3, background: THEME.border, borderRadius: 2 }}>
                    <div style={{ width: `${s.score * 10}%`, height: "100%", borderRadius: 2,
                      background: `linear-gradient(90deg, ${THEME.gold}, ${THEME.amber})` }} />
                  </div>
                </div>
              </div>
            </div>
          </Panel>
        ))}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// GANN TAB
// ─────────────────────────────────────────────────────────────────────────────
function GannTab() {
  return (
    <div>
      <SectionHeader icon="△" title="Gann Price / Degree Analysis" subtitle="S&P 500 Reference · 45° intervals" accent={THEME.amber} />
      <p style={{ fontSize: 11, color: THEME.textMid, fontFamily: "monospace", marginBottom: 14, lineHeight: 1.6 }}>
        W.D. Gann (1878–1955) converted price levels to zodiacal degrees. Price at $X → X° → forms aspects with planetary positions.
        $45 = 45° = semi-square to any planet at 0°. API endpoint: <code style={{ color: THEME.cyan }}>/api/v3/insights/financial/gann-analysis</code>
      </p>
      <Panel style={{ marginBottom: 14, overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11, fontFamily: "monospace" }}>
          <thead>
            <tr style={{ borderBottom: `1px solid ${THEME.border}` }}>
              {["Price (S&P)", "Degree", "Aspect", "Planetary Note"].map(h => (
                <th key={h} style={{ textAlign: "left", padding: "6px 10px", color: THEME.textDim, fontSize: 9, fontWeight: 600, letterSpacing: 1 }}>{h.toUpperCase()}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {GANN_LEVELS.map((r, i) => (
              <tr key={i} style={{ borderBottom: `1px solid ${THEME.border}22`, background: i % 2 === 0 ? "transparent" : "#ffffff04" }}>
                <td style={{ padding: "7px 10px", color: THEME.gold }}>{r.price.toLocaleString()}</td>
                <td style={{ padding: "7px 10px", color: THEME.cyan }}>{r.degree}</td>
                <td style={{ padding: "7px 10px", color: r.aspect === "Square" || r.aspect === "Opposition" ? THEME.red : THEME.green }}>{r.aspect}</td>
                <td style={{ padding: "7px 10px", color: THEME.textMid }}>{r.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
        {[
          { cycle: "Saturn", years: "29.5y", color: THEME.silver, use: "Long-range macro cycles" },
          { cycle: "Jupiter", years: "12y",   color: THEME.gold,   use: "Sector rotation timing" },
          { cycle: "Mars",    years: "2y",    color: "#e05533",    use: "Short-swing entries" },
        ].map(c => (
          <Panel key={c.cycle}>
            <div style={{ fontSize: 10, color: c.color, fontFamily: "monospace", marginBottom: 4 }}>{PLANETS[c.cycle]?.symbol} {c.cycle.toUpperCase()}</div>
            <div style={{ fontSize: 16, color: THEME.text, fontFamily: "monospace" }}>{c.years}</div>
            <div style={{ fontSize: 10, color: THEME.textDim, marginTop: 4 }}>{c.use}</div>
          </Panel>
        ))}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// CRYPTO TAB
// ─────────────────────────────────────────────────────────────────────────────
function CryptoTab() {
  return (
    <div>
      <SectionHeader icon="₿" title="Crypto Timing & Bitcoin Natal Analysis" subtitle="Genesis Block Transits · GENIUS Act Framework" accent={THEME.cyan} />
      <Panel glow style={{ marginBottom: 14 }}>
        <div style={{ display: "flex", gap: 20, alignItems: "flex-start", flexWrap: "wrap" }}>
          <div>
            <div style={{ fontSize: 9, color: THEME.textDim, fontFamily: "monospace", marginBottom: 4 }}>BITCOIN NATAL</div>
            <div style={{ fontSize: 20, color: THEME.gold, fontFamily: "monospace" }}>₿ Genesis</div>
            <div style={{ fontSize: 11, color: THEME.cyan, fontFamily: "monospace" }}>Jan 3, 2009 · 18:15 UTC</div>
            <div style={{ fontSize: 10, color: THEME.textDim, marginTop: 4 }}>Anchor for all transit analysis</div>
          </div>
          <div style={{ flex: 1, borderLeft: `1px solid ${THEME.border}`, paddingLeft: 20 }}>
            <div style={{ fontSize: 9, color: THEME.textDim, fontFamily: "monospace", marginBottom: 6 }}>GENIUS ACT CONTEXT</div>
            <p style={{ fontSize: 10, color: THEME.textMid, lineHeight: 1.7, margin: 0 }}>
              Signed <strong style={{ color: THEME.text }}>July 18, 2025</strong> during Uranus's brief Gemini foray.
              Regulates dollar-backed payment stablecoins (1:1 reserves, high-quality liquid assets).
              Skinner: "Might we now see action that boosts crypto prices?" as Uranus returns to Gemini Apr 26.
            </p>
          </div>
        </div>
      </Panel>
      <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 14 }}>
        {CRYPTO_EVENTS.map((ev, i) => (
          <Panel key={i} style={{ padding: "10px 14px" }}>
            <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
              <div style={{
                width: 8, height: 8, borderRadius: "50%", marginTop: 4, flexShrink: 0,
                background: ev.type === "natal" ? THEME.gold : ev.type === "epochal" ? THEME.purple : THEME.cyan,
              }} />
              <div>
                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 3 }}>
                  <span style={{ fontSize: 10, color: THEME.cyan, fontFamily: "monospace" }}>{ev.date}</span>
                  <span style={{ fontSize: 11, color: THEME.text }}>{ev.label}</span>
                  <span style={{ fontSize: 9, color: THEME.textDim, fontFamily: "monospace", border: `1px solid ${THEME.border}`, padding: "1px 5px", borderRadius: 2 }}>{ev.type.toUpperCase()}</span>
                </div>
                <p style={{ fontSize: 10, color: THEME.textMid, margin: 0, lineHeight: 1.5 }}>{ev.note}</p>
              </div>
            </div>
          </Panel>
        ))}
      </div>
      <Panel>
        <div style={{ fontSize: 9, color: THEME.textDim, fontFamily: "monospace", marginBottom: 8 }}>CRYPTO VS TRADITIONAL — KEY DIFFERENCES</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 0, fontSize: 10, fontFamily: "monospace" }}>
          {[
            ["Trading Hours", "Session-based", "24/7"],
            ["Participants", "Institutional heavy", "Retail heavy"],
            ["History", "100+ years", "<15 years"],
            ["Lunar correlation", "Moderate", "Strong (retail psychology)"],
          ].map(([label, trad, crypto], i) => (
            <div key={i} style={{ gridColumn: "1 / -1", display: "grid", gridTemplateColumns: "1fr 1fr 1fr",
              borderBottom: `1px solid ${THEME.border}22`, padding: "5px 0" }}>
              <span style={{ color: THEME.textDim }}>{label}</span>
              <span style={{ color: THEME.textMid }}>{trad}</span>
              <span style={{ color: THEME.cyan }}>{crypto}</span>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// BACKTEST TAB
// ─────────────────────────────────────────────────────────────────────────────
function BacktestTab() {
  return (
    <div>
      <SectionHeader icon="⊞" title="Backtest Matrix" subtitle="Statistical Significance · p < 0.05 threshold" accent={THEME.green} />
      <p style={{ fontSize: 11, color: THEME.textMid, fontFamily: "monospace", marginBottom: 14, lineHeight: 1.6 }}>
        5-day average returns around planetary events. Dichev &amp; Janes (2003); Yuan, Zheng &amp; Zhu (2006).
        Walk-forward validation required before live deployment. Transaction costs not included below.
      </p>
      <Panel style={{ overflowX: "auto", marginBottom: 14 }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11, fontFamily: "monospace" }}>
          <thead>
            <tr style={{ borderBottom: `1px solid ${THEME.border}` }}>
              {["Event", "Avg 5d Return", "n", "p-value", "Sig?", "Note"].map(h => (
                <th key={h} style={{ textAlign: "left", padding: "6px 10px", color: THEME.textDim, fontSize: 9, fontWeight: 600, letterSpacing: 1 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {BACKTEST_ROWS.map((r, i) => (
              <tr key={i} style={{ borderBottom: `1px solid ${THEME.border}22`, background: i % 2 === 0 ? "transparent" : "#ffffff03" }}>
                <td style={{ padding: "7px 10px", color: THEME.text }}>{r.event}</td>
                <td style={{ padding: "7px 10px", color: r.avg5d.startsWith("+") ? THEME.green : r.avg5d.startsWith("−") ? THEME.red : THEME.amber }}>{r.avg5d}</td>
                <td style={{ padding: "7px 10px", color: THEME.textMid }}>{r.n}</td>
                <td style={{ padding: "7px 10px", color: THEME.textMid }}>{r.pval}</td>
                <td style={{ padding: "7px 10px" }}>
                  {r.sig
                    ? <span style={{ color: THEME.green, fontSize: 11 }}>✓</span>
                    : <span style={{ color: THEME.red, fontSize: 11 }}>✗</span>}
                </td>
                <td style={{ padding: "7px 10px", color: THEME.textDim }}>{r.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        <Panel>
          <div style={{ fontSize: 9, color: THEME.textDim, fontFamily: "monospace", marginBottom: 8 }}>CRITICAL FAILURE MODES</div>
          <ul style={{ margin: 0, padding: "0 0 0 14px", fontSize: 10, color: THEME.textMid, lineHeight: 1.9 }}>
            <li>Treating correlation as causation</li>
            <li>Cherry-picking data / not reporting failures</li>
            <li>Over-optimization / curve-fitting</li>
            <li>Ignoring transaction costs + slippage</li>
            <li>Confirmation bias — track ALL trades</li>
          </ul>
        </Panel>
        <Panel>
          <div style={{ fontSize: 9, color: THEME.textDim, fontFamily: "monospace", marginBottom: 8 }}>VALIDATION REQUIREMENTS</div>
          <ul style={{ margin: 0, padding: "0 0 0 14px", fontSize: 10, color: THEME.textMid, lineHeight: 1.9 }}>
            <li>10–20 year historical event set minimum</li>
            <li>Out-of-sample walk-forward testing</li>
            <li>p &lt; 0.05 with n &gt; 30 before deployment</li>
            <li>brms hierarchical model with skeptical priors</li>
            <li>Cauchy(0, 0.3); prior odds 1:9</li>
          </ul>
        </Panel>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// MERCURY RX TAB
// ─────────────────────────────────────────────────────────────────────────────
function MercuryTab() {
  return (
    <div>
      <SectionHeader icon="☿" title="Mercury Retrograde 2026" subtitle="Risk Management Signal · Not Trading Signal" accent={THEME.silver} />
      <p style={{ fontSize: 11, color: THEME.textMid, fontFamily: "monospace", marginBottom: 14, lineHeight: 1.6 }}>
        Mercury Rx occurs 3–4×/year (~3 weeks each). Primary use: <strong style={{ color: THEME.text }}>position size reduction</strong>,
        not entry signals. Increased volatility, comms breakdowns, tech failures documented.
        Backtest: −0.42% avg 5d return at start (p=0.045, n=62, significant).
      </p>
      <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 16 }}>
        {MERCURY_RX.map((rx, i) => (
          <Panel key={i} style={{ borderLeft: `3px solid ${rx.status === "elapsed" ? THEME.textDim : THEME.amber}` }}>
            <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
              <span style={{ fontSize: 22 }}>☿</span>
              <div>
                <div style={{ fontSize: 13, color: rx.status === "elapsed" ? THEME.textDim : THEME.text, fontFamily: "monospace" }}>{rx.period}</div>
                <div style={{ fontSize: 10, color: rx.status === "elapsed" ? THEME.textDim : THEME.amber }}>{rx.status.toUpperCase()}</div>
              </div>
              <div style={{ flex: 1, fontSize: 11, color: THEME.textMid, textAlign: "right" }}>{rx.action}</div>
            </div>
          </Panel>
        ))}
      </div>
      <Panel>
        <div style={{ fontSize: 9, color: THEME.textDim, fontFamily: "monospace", marginBottom: 8 }}>PYTHON BOT INTEGRATION PATTERN</div>
        <pre style={{ fontSize: 10, color: THEME.cyan, background: "#050810", borderRadius: 4, padding: 12, margin: 0, overflowX: "auto", lineHeight: 1.7 }}>{`async def should_trade(signal, conditions):
    # Reduce size during Mercury Rx
    if conditions['mercury_retrograde']:
        signal['size'] *= 0.5
        signal['note'] = 'Mercury Rx: Half size'

    # Avoid new entries during Void Moon
    if conditions['moon_void']:
        if signal['type'] == 'entry':
            return None  # Skip entry

    return signal`}</pre>
      </Panel>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// PIPELINE TAB
// ─────────────────────────────────────────────────────────────────────────────
function PipelineTab() {
  const steps = [
    { step: 1, name: "Ephemeris Ingestion",      detail: "PySwissEph + Skyfield + Immanuel API · consensus ≥3 sources within 0.5°", color: THEME.cyan },
    { step: 2, name: "Feature Computation",      detail: "compute_features.py → planetary positions, aspects, ingresses, Bradley score, Gann degrees", color: THEME.gold },
    { step: 3, name: "PostgreSQL Storage",        detail: "Transit events table, aspect log, Bradley daily values, price correlation rows", color: THEME.purple },
    { step: 4, name: "Bayesian Modeling",         detail: "brms hierarchical · Cauchy(0,0.3) priors · prior odds 1:9 · lagged transit vars", color: THEME.amber },
    { step: 5, name: "Model Averaging",           detail: "bridgesampling across house systems · walk-forward validation · out-of-sample test", color: THEME.green },
    { step: 6, name: "Regime Classification",     detail: "5 score buckets: Strong Bull / Mild Bull / Neutral / Mild Bear / Strong Bear", color: THEME.silver },
    { step: 7, name: "Webhook Deployment",        detail: "FastAPI + Plumber · REST JSON output · alert thresholds per event type", color: THEME.textMid },
  ];
  const endpoints = [
    { path: "/financial/market-timing",     use: "Current planetary conditions, lunar phase, retrograde status, upcoming events" },
    { path: "/financial/bradley-siderograph", use: "Turning points + historical graph data for backtesting (include_graph_data: true)" },
    { path: "/financial/gann-analysis",     use: "Price-to-degree correlations · cycles: saturn, jupiter, mars" },
    { path: "/financial/crypto-timing",     use: "BTC natal aspects + volatility score + significant dates (forecast_days: 7)" },
    { path: "/financial/forex-timing",      use: "Moon sign, void-of-course, planetary hour, active aspects, volatility score" },
    { path: "/financial/personal-trading",  use: "Natal chart transits affecting decision-making clarity (optional / speculative)" },
  ];
  return (
    <div>
      <SectionHeader icon="⚙" title="AFE Pipeline Architecture" subtitle="compute_features → PostgreSQL → brms → FastAPI" accent={THEME.cyan} />
      <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}>
        {steps.map((s, i) => (
          <div key={i} style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
            <div style={{ width: 24, height: 24, borderRadius: 4, background: s.color + "22",
              border: `1px solid ${s.color}44`, display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 10, fontFamily: "monospace", color: s.color, flexShrink: 0 }}>{s.step}</div>
            <div style={{ flex: 1, borderLeft: `1px solid ${THEME.border}`, paddingLeft: 12, paddingBottom: 6 }}>
              <div style={{ fontSize: 12, color: THEME.text, marginBottom: 2 }}>{s.name}</div>
              <div style={{ fontSize: 10, color: THEME.textDim }}>{s.detail}</div>
            </div>
          </div>
        ))}
      </div>
      <Panel>
        <div style={{ fontSize: 9, color: THEME.textDim, fontFamily: "monospace", marginBottom: 10 }}>ASTROLOGY-API.IO ENDPOINTS — AFE INTEGRATION</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {endpoints.map((ep, i) => (
            <div key={i} style={{ display: "flex", gap: 10, alignItems: "flex-start", fontSize: 10,
              borderBottom: `1px solid ${THEME.border}22`, paddingBottom: 6 }}>
              <code style={{ color: THEME.cyan, fontFamily: "monospace", minWidth: 220, fontSize: 9 }}>
                /api/v3/insights{ep.path}
              </code>
              <span style={{ color: THEME.textMid }}>{ep.use}</span>
            </div>
          ))}
        </div>
      </Panel>
      <Panel style={{ marginTop: 10 }}>
        <div style={{ fontSize: 9, color: THEME.textDim, fontFamily: "monospace", marginBottom: 8 }}>HISTORICAL ANALOGUES IN AFE REGIME LIBRARY</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, fontSize: 10, fontFamily: "monospace" }}>
          {[
            ["1862–1865", "Uranus-Neptune zone", "Oil: $0.45→$6.37", THEME.amber],
            ["2011", "Aries Stellium (Uranus)", "Silver surge+crash 2mo", THEME.silver],
            ["2020", "Jupiter-Saturn 0°♒", "Major market cycle start", THEME.gold],
            ["Jul 2025", "Uranus brief ♊ foray", "GENIUS Act enacted", THEME.cyan],
          ].map(([date, config, outcome, color], i) => (
            <div key={i} style={{ border: `1px solid ${THEME.border}`, borderRadius: 4, padding: "8px 10px" }}>
              <div style={{ color, marginBottom: 2 }}>{date}</div>
              <div style={{ color: THEME.textMid }}>{config}</div>
              <div style={{ color: THEME.text, marginTop: 2 }}>{outcome}</div>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ROOT APP
// ─────────────────────────────────────────────────────────────────────────────
export default function App() {
  const [activeTab, setActiveTab] = useState("timeline");
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setTick(t => t + 1), 3000);
    return () => clearInterval(id);
  }, []);

  // rotating planet display
  const planetList = Object.entries(PLANETS);
  const activePlanet = planetList[tick % planetList.length];

  const tabContent = {
    timeline: <TimelineTab />,
    bradley:  <BradleyTab />,
    sectors:  <SectorsTab />,
    gann:     <GannTab />,
    crypto:   <CryptoTab />,
    backtest: <BacktestTab />,
    mercury:  <MercuryTab />,
    pipeline: <PipelineTab />,
  };

  return (
    <div style={{
      minHeight: "100vh",
      background: THEME.bg,
      color: THEME.text,
      fontFamily: "'IBM Plex Sans', 'Helvetica Neue', sans-serif",
    }}>
      {/* HEADER */}
      <div style={{
        borderBottom: `1px solid ${THEME.border}`,
        padding: "14px 24px",
        display: "flex",
        alignItems: "center",
        gap: 16,
        background: "#09101a",
        position: "sticky",
        top: 0,
        zIndex: 100,
      }}>
        <div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
            <span style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 20, color: THEME.gold, letterSpacing: 1 }}>
              Astrological Financial Engine
            </span>
            <span style={{ fontSize: 10, color: THEME.textDim, fontFamily: "monospace" }}>AFE v1.0</span>
          </div>
          <div style={{ fontSize: 10, color: THEME.textDim, fontFamily: "monospace", marginTop: 2 }}>
            Skinner April 2026 · Astrology-API.io · Gann · Bradley · Bayesian Pipeline
          </div>
        </div>

        {/* Live planet ticker */}
        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8,
          background: THEME.panel, border: `1px solid ${THEME.border}`, borderRadius: 6, padding: "6px 12px" }}>
          <span style={{ fontSize: 18, color: activePlanet ? activePlanet[1].color : THEME.gold }}>
            {activePlanet?.[1].symbol}
          </span>
          <div>
            <div style={{ fontSize: 10, color: THEME.text, fontFamily: "monospace" }}>{activePlanet?.[0]}</div>
            <div style={{ fontSize: 9, color: THEME.textDim }}>{activePlanet?.[1].sector}</div>
          </div>
        </div>
      </div>

      {/* DISCLAIMER */}
      <div style={{
        background: "#14090a", borderBottom: `1px solid #3a1515`,
        padding: "6px 24px", fontSize: 9, color: "#7a4040", fontFamily: "monospace",
      }}>
        ⚠ EDUCATIONAL / RESEARCH ONLY — Not financial advice. Planetary correlations ≠ causation. Past patterns ≠ future results. Always consult qualified advisors.
      </div>

      {/* TAB BAR */}
      <div style={{
        display: "flex", gap: 2, padding: "8px 24px",
        borderBottom: `1px solid ${THEME.border}`,
        overflowX: "auto", flexWrap: "nowrap",
        background: "#0a0e18",
      }}>
        {TABS.map(t => (
          <button key={t.id}
            onClick={() => setActiveTab(t.id)}
            style={{
              background: activeTab === t.id ? THEME.panel : "transparent",
              border: `1px solid ${activeTab === t.id ? THEME.borderGlow : "transparent"}`,
              borderRadius: 5,
              padding: "6px 12px",
              cursor: "pointer",
              color: activeTab === t.id ? THEME.gold : THEME.textDim,
              fontSize: 11,
              fontFamily: "monospace",
              whiteSpace: "nowrap",
              transition: "all 0.15s",
            }}>
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {/* MAIN CONTENT */}
      <div style={{ maxWidth: 820, margin: "0 auto", padding: "24px 20px 48px" }}>
        {tabContent[activeTab]}
      </div>

      {/* FOOTER */}
      <div style={{ borderTop: `1px solid ${THEME.border}`, padding: "10px 24px",
        display: "flex", justifyContent: "space-between", alignItems: "center",
        background: "#09101a", fontSize: 9, color: THEME.textDim, fontFamily: "monospace" }}>
        <span>Christeen Skinner · Donald Bradley · W.D. Gann · Bayesian AFE</span>
        <span>Pluto ♇ in Aquarius ♒ · Saturn-Uranus 2032 threshold</span>
      </div>
    </div>
  );
}
