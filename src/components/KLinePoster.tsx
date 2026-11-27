interface PosterEvent {
  year: number;
  phase: string;
  label: string;
  title: string;
  detail: string;
  close: number;
}

export interface PosterConfig {
  person: string;
  scope: string;
  birthYear: number;
  initialScore: number;
  phases: { name: string; glyph: string; role: string }[];
  events: PosterEvent[];
}

const RED = "#FF4D4F";
const GREEN = "#2EE6A8";
const GOLD = "#DFBC75";
const BLUE = "#9BB9FA";
const DIM = "#8A8F98";
const FAINT = "#565C64";

function cut(text: string, max: number) {
  const chars = Array.from(text ?? "");
  return chars.length > max ? `${chars.slice(0, max).join("")}…` : chars.join("");
}

function money(value: number) {
  return value.toFixed(2);
}

function sign(value: number) {
  return `${value >= 0 ? "+" : ""}${value.toFixed(2)}`;
}

/** A static mid-life frame of the Life K-Line player, used as the work-wall poster. */
export default function KLinePoster({
  config,
  className,
  variant = "poster",
  fit = "meet",
}: {
  config: PosterConfig;
  className?: string;
  variant?: "poster" | "mini";
  fit?: "meet" | "slice";
}) {
  const events = config.events ?? [];
  if (events.length < 2) return <div className={className} aria-hidden />;

  const index = Math.max(1, Math.min(events.length - 1, Math.round((events.length - 1) * 0.55)));
  const event = events[index];
  const prevClose = index === 0 ? config.initialScore : events[index - 1].close;
  const change = event.close - prevClose;
  const pct = prevClose ? (change / Math.abs(prevClose)) * 100 : 0;
  const color = change >= 0 ? RED : GREEN;
  const phase = config.phases.find((p) => p.name === event.phase) ?? config.phases[0];
  const phaseEvents = events.filter((e) => e.phase === event.phase);
  const phaseSeen = phaseEvents.filter((e) => e.year <= event.year).length;
  const phaseProgress = Math.max(0.04, Math.min(1, phaseSeen / Math.max(1, phaseEvents.length)));
  const age = Math.max(0, event.year - (config.birthYear || events[0].year));
  const prior = events.slice(0, index + 1).map((e) => e.close);
  const hi = Math.max(config.initialScore, ...prior);
  const lo = Math.min(config.initialScore, ...prior);
  const vsIssue = config.initialScore ? ((event.close - config.initialScore) / Math.abs(config.initialScore)) * 100 : 0;
  const facts = events.slice(0, index + 1).slice(-3).reverse();

  const W = 540;
  const H = variant === "mini" ? 300 : 810;
  const chartTop = variant === "mini" ? 96 : 244;
  const chartBottom = variant === "mini" ? 258 : 514;
  const padX = 24;
  const innerW = W - padX * 2;
  const innerH = chartBottom - chartTop;

  const values: number[] = [];
  let running = config.initialScore;
  for (const e of events.slice(0, index + 1)) {
    values.push(running, e.close);
    running = e.close;
  }
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const y = (value: number) => chartTop + innerH - ((value - min) / span) * innerH * 0.88 - innerH * 0.06;
  const step = innerW / Math.max(1, index + 1);
  const bodyW = Math.max(3, Math.min(13, step * 0.52));

  const candles = events.slice(0, index + 1).map((e, i) => {
    const close = e.close;
    const open = i === 0 ? config.initialScore : events[i - 1].close;
    const up = close >= open;
    const cx = padX + step * i + step / 2;
    const top = y(Math.max(open, close));
    const bottom = y(Math.min(open, close));
    const bodyH = Math.max(1.4, bottom - top);
    const candleColor = up ? RED : GREEN;
    const node = (
      <g key={`${e.year}-${i}`}>
        <line x1={cx} y1={top - 4} x2={cx} y2={bottom + 4} stroke={candleColor} strokeWidth="1" opacity="0.55" />
        <rect
          x={cx - bodyW / 2}
          y={top}
          width={bodyW}
          height={bodyH}
          fill={up ? "none" : candleColor}
          stroke={candleColor}
          strokeWidth="1.1"
        />
      </g>
    );
    return node;
  });

  const ma = (window: number) => {
    const points: string[] = [];
    for (let i = 0; i <= index; i++) {
      const slice = events.slice(Math.max(0, i - window + 1), i + 1).map((e) => e.close);
      const avg = slice.reduce((a, b) => a + b, 0) / slice.length;
      const cx = padX + step * i + step / 2;
      points.push(`${cx.toFixed(1)},${y(avg).toFixed(1)}`);
    }
    return points.join(" ");
  };

  const phaseSegments: { name: string; glyph: string; from: number; to: number }[] = [];
  for (let i = 0; i <= index; i++) {
    const name = events[i].phase;
    const last = phaseSegments[phaseSegments.length - 1];
    if (last && last.name === name) last.to = i;
    else phaseSegments.push({ name, glyph: config.phases.find((p) => p.name === name)?.glyph ?? "·", from: i, to: i });
  }

  if (variant === "mini") {
    return (
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio={fit === "slice" ? "xMidYMid slice" : undefined} className={className} role="img" aria-label={`${config.person}的人生 K 线缩略图`}>
        <rect width={W} height={H} fill="#07080B" />
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1={padX} x2={W - padX} y1={chartTop + innerH * f} y2={chartTop + innerH * f} stroke="rgba(255,255,255,0.05)" />
        ))}
        <text x={padX} y={38} fill="#ECEEF1" fontSize="27" fontFamily="var(--font-display)" fontWeight="700">
          {cut(config.person, 8)}
        </text>
        <text x={padX} y={60} fill={DIM} fontSize="13" fontFamily="var(--font-sans)">
          {cut(config.scope, 14)}
        </text>
        <text x={W - padX} y={44} fill={color} fontSize="40" textAnchor="end" fontFamily="var(--font-mono)" fontWeight="800">
          {money(event.close)}
        </text>
        <text x={W - padX} y={65} fill={color} fontSize="14" textAnchor="end" fontFamily="var(--font-mono)">
          {sign(pct)}%　{sign(change)}
        </text>
        <text x={padX} y={84} fill={DIM} fontSize="12" fontFamily="var(--font-mono)">
          {event.year}　·　约{age}岁　·　{phase?.name ?? event.phase}
        </text>
        {candles}
        {phaseSegments.map((s) => {
          const x1 = padX + step * s.from;
          const width = Math.max(2, step * (s.to - s.from + 1) - 1);
          return (
            <g key={`${s.name}-${s.from}`}>
              <rect x={x1} y={266} width={width} height={16} fill={s.name === event.phase ? "#344965" : "#202630"} />
              {width > 38 && (
                <text x={x1 + width / 2} y={278} fill="#ECEEF1" fontSize="10" textAnchor="middle" fontFamily="var(--font-sans)">
                  {s.name}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    );
  }

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} role="img" aria-label={`${config.person}的人生 K 线`}>
      <rect width={W} height={H} fill="#07080B" />
      <rect x="0" y="0" width={W} height={H} fill="url(#posterGlow)" opacity="0.85" />
      <defs>
        <radialGradient id="posterGlow" cx="78%" cy="10%" r="70%">
          <stop offset="0%" stopColor="#14202b" />
          <stop offset="100%" stopColor="#07080B" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect x={padX} y="26" width="62" height="62" fill="#111823" stroke={GOLD} strokeOpacity="0.55" />
      <text x={padX + 31} y="70" textAnchor="middle" fill={GOLD} fontSize="34" fontFamily="var(--font-sans)" fontWeight="700">
        {cut(Array.from(config.person)[0] ?? "人", 1)}
      </text>
      <text x={padX + 78} y="56" fill="#ECEEF1" fontSize="33" fontFamily="var(--font-display)" fontWeight="700">
        {cut(config.person, 9)}
      </text>
      <text x={padX + 79} y="82" fill={DIM} fontSize="14" fontFamily="var(--font-sans)">
        {cut(config.scope, 18)}
      </text>

      <text x={padX} y="134" fill="#BED6FF" fontSize="46" fontFamily="var(--font-mono)" fontWeight="700">
        {event.year}
      </text>
      <text x={padX} y="162" fill="#ECEEF1" fontSize="17" fontFamily="var(--font-sans)">
        约{age}岁 · {phase?.name ?? event.phase}
      </text>

      <rect x={W - padX - 168} y="96" width="168" height="50" fill={color} opacity="0.1" />
      <text x={W - padX - 6} y="132" textAnchor="end" fill={color} fontSize="44" fontFamily="var(--font-mono)" fontWeight="800">
        {money(event.close)}
      </text>
      <text x={W - padX - 6} y="166" textAnchor="end" fill={color} fontSize="16" fontFamily="var(--font-mono)" fontWeight="600">
        {sign(pct)}%　{sign(change)}
      </text>

      {[
        ["历史最高", money(hi), "#ECEEF1"],
        ["历史最低", money(lo), "#ECEEF1"],
        ["发行价", money(config.initialScore), "#ECEEF1"],
        ["较发行价", `${sign(vsIssue)}%`, vsIssue >= 0 ? RED : GREEN],
      ].map(([label, value, tint], i) => (
        <g key={label}>
          <text x={padX + 125 * i} y="200" fill={DIM} fontSize="11" fontFamily="var(--font-sans)">
            {label}
          </text>
          <text x={padX + 125 * i} y="222" fill={tint} fontSize="17" fontFamily="var(--font-mono)" fontWeight="700">
            {value}
          </text>
        </g>
      ))}
      <line x1={padX} x2={W - padX} y1="236" y2="236" stroke="#333C49" />

      <text x={padX} y="260" fill="#ECEEF1" fontSize="15" fontFamily="var(--font-sans)">
        人生指数
      </text>
      <text x={padX + 112} y="260" fill={GOLD} fontSize="12" fontFamily="var(--font-mono)">
        MA5
      </text>
      <text x={padX + 160} y="260" fill={BLUE} fontSize="12" fontFamily="var(--font-mono)">
        MA20
      </text>

      {[0.25, 0.5, 0.75].map((f) => (
        <line key={f} x1={padX} x2={W - padX} y1={chartTop + innerH * f} y2={chartTop + innerH * f} stroke="rgba(255,255,255,0.05)" />
      ))}
      <polyline points={ma(5)} fill="none" stroke={GOLD} strokeWidth="1.1" opacity="0.75" />
      {index >= 5 && <polyline points={ma(20)} fill="none" stroke={BLUE} strokeWidth="1" opacity="0.45" />}
      {candles}

      <rect x={padX + 4} y={chartTop + 8} width="35" height="35" fill="#111823" stroke={color} />
      <text x={padX + 21.5} y={chartTop + 33} textAnchor="middle" fill={color} fontSize="22" fontFamily="var(--font-sans)" fontWeight="800">
        {phase?.glyph ?? "·"}
      </text>

      {phaseSegments.map((s) => {
        const x1 = padX + step * s.from;
        const width = Math.max(2, step * (s.to - s.from + 1) - 1);
        return (
          <g key={`${s.name}-${s.from}`}>
            <rect x={x1} y="526" width={width} height="17" fill={s.name === event.phase ? "#344965" : "#202630"} />
            {width > 34 && (
              <text x={x1 + width / 2} y="538" textAnchor="middle" fill="#ECEEF1" fontSize="10" fontFamily="var(--font-sans)">
                {s.name}
              </text>
            )}
          </g>
        );
      })}
      {events.slice(0, index + 1).map((e, i) => {
        if (i > 0 && events[i - 1].year === e.year) return null;
        const x = padX + step * i + step / 2;
        if (step * i < 20) return null;
        return (
          <text key={`y-${e.year}-${i}`} x={x} y="558" textAnchor="middle" fill={FAINT} fontSize="9" fontFamily="var(--font-mono)">
            {e.year}
          </text>
        );
      })}

      <rect x={padX} y="576" width={W - padX * 2} height="3" fill="#29323B" />
      <rect x={padX} y="576" width={(W - padX * 2) * phaseProgress} height="3" fill={color} />
      <text x={W - padX} y="598" textAnchor="end" fill={DIM} fontSize="12" fontFamily="var(--font-sans)">
        {event.phase}进度 {Math.round(phaseProgress * 100)}%
      </text>

      <text x={padX} y="620" fill={DIM} fontSize="11" fontFamily="var(--font-sans)">
        当前身份
      </text>
      <text x={padX} y="648" fill="#ECEEF1" fontSize="25" fontFamily="var(--font-display)" fontWeight="600">
        {cut(phase?.role ?? event.phase, 12)}
      </text>

      <text x={padX} y="682" fill="#B5CDF2" fontSize="14" fontFamily="var(--font-sans)">
        大事记
      </text>
      {facts.map((fact, i) => {
        const top = 698 + i * 36;
        const last = i === 0;
        return (
          <g key={`${fact.year}-${fact.title}`}>
            {last && <rect x={padX} y={top - 4} width={W - padX * 2} height="35" fill="#151920" />}
            {last && <rect x={padX} y={top - 4} width="2.5" height="35" fill={color} />}
            <text x={padX + 10} y={top + 12} fill={last ? color : DIM} fontSize="11" fontFamily="var(--font-mono)">
              {fact.year}
            </text>
            <text x={padX + 58} y={top + 12} fill="#ECEEF1" fontSize={last ? 15 : 13} fontFamily="var(--font-sans)" fontWeight={last ? 600 : 400}>
              {cut(fact.title, last ? 18 : 22)}
            </text>
          </g>
        );
      })}

      <line x1={padX} x2={W - padX} y1="788" y2="788" stroke="#262B35" />
      <text x={padX} y="802" fill={FAINT} fontSize="9" fontFamily="var(--font-mono)">
        VIBE CODING 大赏 · 创意演绎 · 虚拟评分
      </text>
      <text x={W - padX} y="802" textAnchor="end" fill={FAINT} fontSize="9" fontFamily="var(--font-mono)">
        MID-LIFE FRAME
      </text>
    </svg>
  );
}