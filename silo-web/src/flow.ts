/** فلو دیاگرام عملیات بهینه‌سازی: SVG مستقل (رنگ‌های ثابت روی زمینهٔ سفید تا در هر تم و در خروجی PDF/Word خوانا باشد) */
type Box = { id: string; x: number; y: number; w: number; h: number; t: string[]; k: "in" | "proc" | "ga" | "ref" | "out" | "dec" };
const W = 780, H = 905;
const COL: Record<Box["k"], [string, string]> = { in: ["#e6f4ff", "#1677ff"], proc: ["#f5f5f5", "#595959"], ga: ["#f6ffed", "#389e0d"], ref: ["#fff7e6", "#d46b08"], out: ["#f9f0ff", "#722ed1"], dec: ["#fffbe6", "#d4b106"] };

const B: Box[] = [
  { id: "in", x: 190, y: 12, w: 400, h: 50, k: "in", t: ["ورودی‌ها", "شهرستان‌ها (خرید و ظرفیت) · سایت‌های نامزد · مقصدها · مفروضات"] },
  { id: "build", x: 190, y: 92, w: 400, h: 56, k: "proc", t: ["ساخت نمونه  ENG.build", "ماتریس فاصله · جدول کیفیت (ضایعات، انرژی هر تن) · ضرایب هزینه و CO₂"] },
  { id: "split", x: 290, y: 178, w: 200, h: 40, k: "dec", t: ["دو مسیر حل"] },

  { id: "r1", x: 30, y: 258, w: 300, h: 52, k: "ref", t: ["ε-قید: کمینه Z₁ با Z₃ ≤ ε", "چند مقدار ε روی بازهٔ ضایعات"] },
  { id: "r2", x: 30, y: 340, w: 300, h: 52, k: "ref", t: ["حل MILP با HiGHS (Python)", "متغیر دودویی y + جریان x, w, u"] },
  { id: "r3", x: 30, y: 422, w: 300, h: 52, k: "ref", t: ["جبههٔ مرجع دقیق", "ذخیره‌شده در برنامه (بذر و مقایسه)"] },

  { id: "g1", x: 450, y: 258, w: 300, h: 52, k: "ga", t: ["NSGA-II: جمعیت اولیه", "بردار ژن «کلید تصادفی» در بازهٔ ۰ تا ۱"] },
  { id: "g2", x: 450, y: 340, w: 300, h: 52, k: "ga", t: ["رمزگشایی ژن", "مجموعهٔ سیلوهای بازِ y (حداکثر یک رده برای هر سایت)"] },
  { id: "g3", x: 450, y: 422, w: 300, h: 66, k: "ga", t: ["ارزیابی هر فرد  ENG.evaluate", "جریان کمینه‌هزینه (SSP+SPFA)", "Z₁ هزینه · Z₂ انرژی · Z₃ ضایعات · Z₄ CO₂"] },
  { id: "g4", x: 450, y: 512, w: 300, h: 52, k: "ga", t: ["رتبه‌بندی نامغلوب + فاصلهٔ ازدحام", "انتخاب نخبگان"] },
  { id: "g5", x: 450, y: 594, w: 300, h: 52, k: "ga", t: ["انتخاب، تقاطع، جهش", "تولید نسل بعد"] },
  { id: "g6", x: 450, y: 676, w: 300, h: 44, k: "ga", t: ["جبههٔ پارتوی مرورگر"] },

  { id: "m1", x: 190, y: 752, w: 400, h: 44, k: "proc", t: ["ادغام طرح‌ها و حذف تکراری", "طرح‌های مرجع + NSGA-II"] },
  { id: "m2", x: 190, y: 822, w: 400, h: 44, k: "proc", t: ["رتبه‌بندی آنتروپی–TOPSIS  ←  طرح انتخابی"] },
  { id: "o1", x: 20, y: 856, w: 150, h: 42, k: "out", t: ["مالی: NPV و IRR"] },
  { id: "o2", x: 615, y: 856, w: 150, h: 42, k: "out", t: ["حساسیت و سناریوها"] },
];
const byId = Object.fromEntries(B.map((b) => [b.id, b]));
const bot = (b: Box): [number, number] => [b.x + b.w / 2, b.y + b.h];
const top = (b: Box): [number, number] => [b.x + b.w / 2, b.y];

const arrow = (p: [number, number][], label?: string, lp?: [number, number]) => {
  const d = p.map((q, i) => (i ? "L" : "M") + q[0] + " " + q[1]).join(" ");
  return `<path d="${d}" fill="none" stroke="#595959" stroke-width="1.6" marker-end="url(#ah)"/>` +
    (label ? `<text x="${lp![0]}" y="${lp![1]}" font-size="11" fill="#8c1d18" text-anchor="middle">${label}</text>` : "");
};
const e = (a: string, b: string) => arrow([bot(byId[a]), top(byId[b])]);

export function flowSvg(): string {
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="width:100%;height:auto;max-width:${W}px;display:block;margin:auto" role="img" aria-label="فلو دیاگرام عملیات بهینه‌سازی">
<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#595959"/></marker></defs>
<rect x="0" y="0" width="${W}" height="${H}" fill="#ffffff"/>`;
  s += `<text x="95" y="250" font-size="12" font-weight="700" fill="#d46b08" text-anchor="middle">مسیر مرجع (HiGHS)</text><text x="685" y="250" font-size="12" font-weight="700" fill="#389e0d" text-anchor="middle">مسیر مرورگر (NSGA-II)</text>`;
  // لبه‌ها
  s += e("in", "build") + e("build", "split");
  s += arrow([[390, 218], [390, 238], [180, 238], [180, 258]]) + arrow([[390, 218], [390, 238], [600, 238], [600, 258]]);
  s += e("r1", "r2") + e("r2", "r3") + e("g1", "g2") + e("g2", "g3") + e("g3", "g4") + e("g4", "g5");
  // حلقهٔ نسل‌ها (g5 → g2)
  s += `<path d="M750 620 L772 620 L772 366 L750 366" fill="none" stroke="#8c1d18" stroke-width="1.6" stroke-dasharray="5 3" marker-end="url(#ah)"/><text x="768" y="500" font-size="11" fill="#8c1d18" text-anchor="middle" transform="rotate(90 768 500)">تکرار تا نسل G</text>`;
  s += arrow([[600, 646], [600, 676]], "پایان", [622, 664]);
  // ادغام
  s += arrow([[180, 474], [180, 735], [390, 735], [390, 752]]) + arrow([[600, 720], [600, 735], [390, 735], [390, 752]]);
  s += e("m1", "m2");
  s += arrow([[300, 866], [300, 882], [170, 882]]) + arrow([[480, 866], [480, 882], [615, 882]]);
  B.forEach((b) => {
    const [f, st] = COL[b.k];
    const r = b.k === "dec" ? 20 : 8;
    s += `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="${r}" fill="${f}" stroke="${st}" stroke-width="1.5"/>`;
    const n = b.t.length, lh = 16, y0 = b.y + b.h / 2 - ((n - 1) * lh) / 2 + 4;
    b.t.forEach((line, i) => {
      s += `<text x="${b.x + b.w / 2}" y="${y0 + i * lh}" text-anchor="middle" font-size="${i ? 11 : 12.5}" font-weight="${i ? 400 : 700}" fill="${i ? "#434343" : "#1f2329"}">${line}</text>`;
    });
  });
  return s + "</svg>";
}

export const FLOW_STEPS: string[][] = [
  ["۱", "ورودی‌ها: خرید هر شهرستان، ظرفیت موجود، سایت‌های نامزد، مقصدها و مفروضات", "داده‌های برنامه"],
  ["۲", "ساخت نمونه: ماتریس فاصله، جدول کیفیت و ضرایب هزینه/انرژی/ضایعه/CO₂ هر گزینه", "ENG.build"],
  ["۳الف", "مسیر مرجع: ε-قید روی ضایعات؛ حل MILP با HiGHS؛ جبههٔ مرجع دقیق", "silo_app/optimize.py"],
  ["۳ب", "NSGA-II: جمعیت اولیه با نمونه‌گیری مکعب لاتین (ژن‌ها در ۰ تا ۱)", "ENG.nsga2 / Gene"],
  ["۴", "رمزگشایی ژن به مجموعهٔ سیلوهای باز (یک رده برای هر سایت)", "Gene.decode"],
  ["۵", "ارزیابی هر فرد با جریان کمینه‌هزینه (SSP+SPFA) و محاسبهٔ Z₁ تا Z₄", "ENG.evaluate"],
  ["۶", "رتبه‌بندی نامغلوب و فاصلهٔ ازدحام؛ انتخاب نخبگان", "nondominated / nsga2"],
  ["۷", "انتخاب، تقاطع و جهش؛ تکرار گام ۴ تا ۷ تا رسیدن به نسل G", "nsga2"],
  ["۸", "ادغام طرح‌های مرجع و NSGA-II و حذف تکراری", "keyStr"],
  ["۹", "رتبه‌بندی با وزن آنتروپی و TOPSIS و کنترل با انتخاب فازی", "ENG.entropyW / ENG.topsis"],
  ["۱۰", "خروجی‌ها: مالی (NPV، IRR)، حساسیت و سناریوها، نقشه و گزارش", "ENG.finance"],
];
