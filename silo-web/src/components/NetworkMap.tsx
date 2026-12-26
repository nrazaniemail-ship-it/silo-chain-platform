import { A, type PlanEval, type makeModel } from "../engine/service.ts";

const W = A.map.W as number, H = A.map.H as number, fit = A.map.fit;
const fitp = (la: number, lo: number): [number, number] => [fit.x[0] * lo + fit.x[1] * la + fit.x[2], fit.y[0] * lo + fit.y[1] * la + fit.y[2]];
const ok = (o: any) => o.px && Math.abs(o.lat - o.px_ll[0]) < 1e-9 && Math.abs(o.lon - o.px_ll[1]) < 1e-9;
const pos = (o: any): [number, number] => (ok(o) ? o.px : fitp(o.lat, o.lon));

export function NetworkMap({ model, plan }: { model: ReturnType<typeof makeModel>; plan: PlanEval }) {
  const { I } = model, C = I.C as any[], D = I.D;
  const e = plan.e;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", maxHeight: 640, background: "#f5f7fa" }} role="img">
      <image href={`${import.meta.env.BASE_URL}khuzestan_map.jpg`} width={W} height={H} opacity={0.85} />
      {e.X.map((x: any, i: number) => {
        const a = pos(C[x.i]), f = I.facs[x.f], b = fitp(f.lat, f.lon);
        return <line key={"x" + i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#1677ff" strokeOpacity={0.55} strokeWidth={1 + Math.sqrt(x.v) / 40} />;
      })}
      {e.W.map((w: any, i: number) => {
        const f = I.facs[w.f], a = fitp(f.lat, f.lon), b = pos(D.dests[w.k]);
        return <line key={"w" + i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#fa8c16" strokeOpacity={0.5} strokeWidth={1 + Math.sqrt(w.v) / 40} />;
      })}
      {C.map((c, i) => <circle key={"c" + i} cx={pos(c)[0]} cy={pos(c)[1]} r={5} fill="#52c41a" stroke="#fff"><title>{c.n}</title></circle>)}
      {D.dests.map((d: any, k: number) => <rect key={"d" + k} x={pos(d)[0] - 6} y={pos(d)[1] - 6} width={12} height={12} fill="#722ed1" stroke="#fff"><title>{d.n}</title></rect>)}
      {e.act.map((id: number) => {
        const f = I.facs[id], p = fitp(f.lat, f.lon);
        return <polygon key={"f" + id} points={`${p[0]},${p[1] - 9} ${p[0] + 8},${p[1] + 6} ${p[0] - 8},${p[1] + 6}`} fill={f.kind === "new" ? "#f5222d" : "#262626"} stroke="#fff"><title>{f.name}</title></polygon>;
      })}
    </svg>
  );
}

