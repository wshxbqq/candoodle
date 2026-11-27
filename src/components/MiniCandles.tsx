interface EventLike {
  close?: number;
  year?: number;
}

interface Props {
  events: EventLike[];
  width?: number;
  height?: number;
  className?: string;
}

/** A tiny candlestick sparkline used on work cards — drawn from the same close values the player animates. */
export default function MiniCandles({ events, width = 320, height = 180, className }: Props) {
  const series = events.filter((e) => typeof e.close === "number") as { close: number; year?: number }[];
  if (series.length < 2) {
    return <div className={className} aria-hidden />;
  }
  const pad = 10;
  const innerW = width - pad * 2;
  const innerH = height - pad * 2;
  const values: number[] = [];
  let prev = series[0].close;
  for (const point of series) {
    values.push(prev, point.close);
    prev = point.close;
  }
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const y = (v: number) => pad + innerH - ((v - min) / span) * innerH;
  const step = innerW / series.length;
  const bodyW = Math.max(2, Math.min(10, step * 0.5));

  const candles = series.map((point, i) => {
    const close = point.close;
    const open = i === 0 ? series[0].close : series[i - 1].close;
    const up = close >= open;
    const cx = pad + step * i + step / 2;
    const top = y(Math.max(open, close));
    const bottom = y(Math.min(open, close));
    const h = Math.max(1, bottom - top);
    const color = up ? "#FF4D4F" : "#2EE6A8";
    const el = (
      <g key={i}>
        <rect
          x={cx - bodyW / 2}
          y={top}
          width={bodyW}
          height={h}
          fill={up ? "none" : color}
          stroke={color}
          strokeWidth={1}
          opacity={0.95}
        />
        <line x1={cx} y1={top - 2} x2={cx} y2={bottom + 2} stroke={color} strokeWidth={0.8} opacity={0.45} />
      </g>
    );
    return el;
  });

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={className}
      role="img"
      aria-label="人生 K 线缩略图"
      preserveAspectRatio="none"
    >
      {[0.25, 0.5, 0.75].map((f) => (
        <line
          key={f}
          x1={pad}
          x2={width - pad}
          y1={pad + innerH * f}
          y2={pad + innerH * f}
          stroke="rgba(255,255,255,0.05)"
          strokeWidth={1}
        />
      ))}
      {candles}
    </svg>
  );
}
