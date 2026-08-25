import { useCountUp } from './Counter';

export function Sparkline({ data, color = '#6366F1', height = 40, width = 120 }: { data: number[]; color?: string; height?: number; width?: number }) {
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  const pts = data.map((d, i) => {
    const x = (i / (data.length - 1)) * width;
    const y = height - ((d - min) / range) * (height - 6) - 3;
    return [x, y];
  });
  const path = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0]},${p[1]}`).join(' ');
  const area = `${path} L${width},${height} L0,${height} Z`;
  const id = `spark-${color.replace('#', '')}`;
  return (
    <svg width={width} height={height} className="overflow-visible">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.25" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${id})`} />
      <path d={path} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r="3" fill={color} className="animate-pulse-soft" />
    </svg>
  );
}

export function Donut({ segments, size = 140, thickness = 16 }: { segments: { value: number; color: string; label: string }[]; size?: number; thickness?: number }) {
  const total = segments.reduce((s, x) => s + x.value, 0);
  const radius = (size - thickness) / 2;
  const circ = 2 * Math.PI * radius;
  let offset = 0;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#EEF0F5" strokeWidth={thickness} />
        {total > 0 && segments.map((s, i) => {
          const len = (s.value / total) * circ;
          const el = (
            <circle
              key={i}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={s.color}
              strokeWidth={thickness}
              strokeDasharray={`${len} ${circ - len}`}
              strokeDashoffset={-offset}
              strokeLinecap="round"
              style={{ transition: 'stroke-dasharray 0.8s cubic-bezier(0.22,1,0.36,1)' }}
            />
          );
          offset += len;
          return el;
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-bold text-ink-900">{total}</span>
        <span className="text-[10px] font-semibold uppercase tracking-wider text-ink-400">Total</span>
      </div>
    </div>
  );
}

export function BarChart({
  data,
  color = '#6366F1',
  height = 180,
  showCount = true,
}: {
  data: { label: string; value: number }[];
  color?: string;
  height?: number;
  showCount?: boolean;
}) {
  const maxVal = Math.max(...data.map((d) => d.value), 0);
  const maxScale = Math.max(maxVal, 4);

  return (
    <div className="flex items-end gap-2.5 pt-8 pb-2" style={{ height }}>
      {data.map((d, i) => {
        const heightPct = d.value > 0 ? Math.min(100, Math.max(14, (d.value / maxScale) * 100)) : 6;
        const isMax = d.value === maxVal && d.value > 0;

        return (
          <div key={i} className="flex-1 flex flex-col items-center gap-2 group h-full justify-end">
            <div className="w-full flex-1 flex items-end justify-center relative">
              <div
                className={`w-full max-w-[48px] rounded-t-xl transition-all duration-500 ease-spring relative group-hover:brightness-110 ${
                  isMax
                    ? 'bg-gradient-to-t from-royal-600 via-royal-500 to-accent-500 shadow-clay-sm'
                    : d.value > 0
                    ? 'bg-gradient-to-t from-royal-500/90 to-royal-400'
                    : 'bg-ink-300/20'
                }`}
                style={{ height: `${heightPct}%`, minHeight: '6px' }}
              >
                {showCount && (
                  <div
                    className={`absolute -top-7 left-1/2 -translate-x-1/2 text-[11px] font-extrabold px-2 py-0.5 rounded-md shadow-clay-xs border whitespace-nowrap z-10 transition-transform group-hover:scale-110 ${
                      isMax
                        ? 'bg-royal-600 text-white border-royal-400'
                        : d.value > 0
                        ? 'bg-white text-ink-900 border-ink-300/30'
                        : 'bg-white/80 text-ink-400 border-ink-200/20'
                    }`}
                  >
                    {d.value}
                  </div>
                )}
              </div>
            </div>
            <span className="text-[11px] font-bold text-ink-600 tracking-wider">{d.label}</span>
          </div>
        );
      })}
    </div>
  );
}

export function AreaChart({ data, color = '#6366F1', height = 200, labels }: { data: number[]; color?: string; height?: number; labels?: string[] }) {
  const width = 600;
  const max = Math.max(...data) * 1.1;
  const min = Math.min(...data) * 0.9;
  const range = max - min || 1;
  const pts = data.map((d, i) => {
    const x = (i / (data.length - 1)) * width;
    const y = height - ((d - min) / range) * (height - 20) - 10;
    return [x, y];
  });
  const path = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0]},${p[1]}`).join(' ');
  const area = `${path} L${width},${height} L0,${height} Z`;
  const id = `area-${color.replace('#', '')}`;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full" style={{ height }}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.3" />
          <stop offset="100%" stopColor={color} stopOpacity="0.02" />
        </linearGradient>
      </defs>
      {[0.25, 0.5, 0.75].map((g) => (
        <line key={g} x1="0" y1={height * g} x2={width} y2={height * g} stroke="#EEF0F5" strokeWidth="1" />
      ))}
      <path d={area} fill={`url(#${id})`} />
      <path d={path} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      {pts.map((p, i) => (
        <g key={i}>
          <circle cx={p[0]} cy={p[1]} r="4" fill="white" stroke={color} strokeWidth="2" />
          {labels && <text x={p[0]} y={height - 2} textAnchor="middle" className="fill-ink-400 text-[10px] font-medium">{labels[i]}</text>}
        </g>
      ))}
    </svg>
  );
}

export function FunnelChart({ stages }: { stages: { label: string; value: number; color: string }[] }) {
  const max = stages[0]?.value || 1;
  return (
    <div className="space-y-2">
      {stages.map((s, i) => {
        const pct = (s.value / max) * 100;
        const drop = i > 0 ? ((stages[i - 1].value - s.value) / stages[i - 1].value) * 100 : 0;
        return (
          <div key={i} className="flex items-center gap-3">
            <div className="w-20 text-xs font-medium text-ink-500 text-right">{s.label}</div>
            <div className="flex-1 h-9 bg-canvas rounded-lg overflow-hidden relative">
              <div
                className="h-full rounded-lg flex items-center justify-end px-3 transition-all duration-700 ease-spring"
                style={{ width: `${pct}%`, background: s.color }}
              >
                <span className="text-xs font-bold text-white">{s.value.toLocaleString()}</span>
              </div>
            </div>
            {i > 0 && <span className="text-[10px] font-semibold text-coral-500 w-12">-{drop.toFixed(0)}%</span>}
          </div>
        );
      })}
    </div>
  );
}

export function ProgressRing({ value, size = 56, color = '#6366F1', label }: { value: number; size?: number; color?: string; label?: string }) {
  const v = useCountUp(value);
  const thickness = 6;
  const radius = (size - thickness) / 2;
  const circ = 2 * Math.PI * radius;
  const dash = (v / 100) * circ;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#EEF0F5" strokeWidth={thickness} />
        <circle
          cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={color} strokeWidth={thickness}
          strokeDasharray={`${dash} ${circ - dash}`} strokeLinecap="round"
          style={{ transition: 'stroke-dasharray 0.8s ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-sm font-bold text-ink-900">{Math.round(v)}{label ?? '%'}</span>
      </div>
    </div>
  );
}
