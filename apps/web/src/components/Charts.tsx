import { theme } from "antd";

const nf = (x: number) => x.toLocaleString("fa-IR", { maximumFractionDigits: 1 });

/** نمودار میله‌ای افقی ساده (SVG، بدون وابستگی) */
export function BarChart({ data, color, unit = "" }: { data: { label: string; value: number }[]; color?: string; unit?: string }) {
  const { token } = theme.useToken();
  const max = Math.max(1, ...data.map((d) => d.value));
  const rowH = 26, W = 520, L = 130;
  return (
    <svg viewBox={`0 0 ${W} ${data.length * rowH + 8}`} style={{ width: "100%", direction: "ltr" }} role="img">
      {data.map((d, i) => {
        const w = ((W - L - 70) * d.value) / max;
        return (
          <g key={d.label} transform={`translate(0,${i * rowH + 4})`}>
            <text x={L - 6} y={15} textAnchor="end" fontSize={12} fill={token.colorText}>{d.label}</text>
            <rect x={L} y={3} width={Math.max(w, 1)} height={16} rx={3} fill={color ?? token.colorPrimary} />
            <text x={L + w + 5} y={15} fontSize={11} fill={token.colorTextSecondary}>{nf(d.value)}{unit}</text>
          </g>
        );
      })}
    </svg>
  );
}

/** نمودار پراکنش (جبههٔ پارتو): x و y با واحد مستقل، نقطهٔ انتخاب‌شده پررنگ */
export function Scatter({ pts, xl, yl, sel, onPick }: {
  pts: { x: number; y: number; label: string }[]; xl: string; yl: string; sel?: number; onPick?: (i: number) => void;
}) {
  const { token } = theme.useToken();
  const W = 520, H = 300, m = { l: 56, r: 14, t: 12, b: 40 };
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const sx = (v: number) => m.l + ((v - x0) / (x1 - x0 || 1)) * (W - m.l - m.r);
  const sy = (v: number) => H - m.b - ((v - y0) / (y1 - y0 || 1)) * (H - m.t - m.b);
  const ticks = [0, 0.5, 1];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", direction: "ltr" }} role="img">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={m.l} x2={W - m.r} y1={sy(y0 + t * (y1 - y0))} y2={sy(y0 + t * (y1 - y0))} stroke={token.colorBorderSecondary} />
          <text x={m.l - 6} y={sy(y0 + t * (y1 - y0)) + 4} fontSize={10} textAnchor="end" fill={token.colorTextSecondary}>{nf(y0 + t * (y1 - y0))}</text>
          <text x={sx(x0 + t * (x1 - x0))} y={H - m.b + 14} fontSize={10} textAnchor="middle" fill={token.colorTextSecondary}>{nf(x0 + t * (x1 - x0))}</text>
        </g>
      ))}
      <text x={(W + m.l) / 2} y={H - 6} fontSize={11} textAnchor="middle" fill={token.colorText}>{xl}</text>
      <text x={12} y={H / 2} fontSize={11} textAnchor="middle" fill={token.colorText} transform={`rotate(-90 12 ${H / 2})`}>{yl}</text>
      {pts.map((p, i) => (
        <circle key={i} cx={sx(p.x)} cy={sy(p.y)} r={i === sel ? 7 : 5} fill={i === sel ? token.colorError : token.colorPrimary}
          fillOpacity={0.85} stroke={token.colorBgContainer} style={{ cursor: onPick ? "pointer" : "default" }} onClick={() => onPick?.(i)}>
          <title>{p.label}</title>
        </circle>
      ))}
    </svg>
  );
}

/** نمودار گردبادی برای تحلیل حساسیت */
export function Tornado({ base, rows }: { base: number; rows: { label: string; lo: number; hi: number }[] }) {
  const { token } = theme.useToken();
  const W = 560, L = 130, rowH = 26;
  const span = Math.max(1e-9, ...rows.map((r) => Math.max(Math.abs(r.lo - base), Math.abs(r.hi - base))));
  const cx = L + (W - L) / 2, k = (W - L - 20) / 2 / span;
  return (
    <svg viewBox={`0 0 ${W} ${rows.length * rowH + 10}`} style={{ width: "100%", direction: "ltr" }} role="img">
      <line x1={cx} x2={cx} y1={0} y2={rows.length * rowH + 6} stroke={token.colorTextSecondary} />
      {rows.map((r, i) => {
        const y = i * rowH + 4, a = (r.lo - base) * k, b = (r.hi - base) * k;
        return (
          <g key={r.label}>
            <text x={L - 6} y={y + 15} fontSize={12} textAnchor="end" fill={token.colorText}>{r.label}</text>
            <rect x={cx + Math.min(0, a)} y={y + 2} width={Math.abs(a)} height={16} fill={token.colorSuccess} />
            <rect x={cx + Math.min(0, b)} y={y + 2} width={Math.abs(b)} height={16} fill={token.colorError} fillOpacity={0.85} />
          </g>
        );
      })}
    </svg>
  );
}
