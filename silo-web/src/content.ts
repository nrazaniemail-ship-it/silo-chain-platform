/* متن لایه‌های ایستا (مقدمه، روابط، فرمول‌بندی، راهنما، کد، درباره). ثابت‌های مورد اعتماد؛ فقط عددها از داده می‌آیند. */
const nf = (x: number, d = 0) => (Number.isFinite(x) ? x.toLocaleString("fa-IR", { maximumFractionDigits: d }) : "—");
const li = (a: string[]) => "<ul>" + a.map((x) => `<li>${x}</li>`).join("") + "</ul>";
const T = (head: string[], rows: string[][]) =>
  `<div class="tw"><table class="dt"><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows
    .map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`)
    .join("")}</tbody></table></div>`;

import { flowSvg, FLOW_STEPS } from "./flow.ts";
import { glossaryRows, GLOSSARY_HEAD } from "./glossary.ts";
export { flowSvg, FLOW_STEPS };

/** توضیح دقیق هر پارامتر مفروضات */
export const PARAM_DESC: Record<string, string> = {
  loss_value_mult: "ضریب تبدیل ضایعات به پول: هر تن گندم ضایع‌شده «قیمت گندم × این ضریب» در هزینه حساب می‌شود، چون علاوه بر خود محصول، هزینهٔ تأمین جایگزین و افت کیفیت را هم دربر دارد. افزایش آن ذخیره‌سازی را توجیه‌پذیرتر می‌کند.",
  interest: "نرخ تنزیل «واقعی» (قیمت‌ها ثابت و بدون تورم فرض شده‌اند). نرخ سالانه برای تبدیل سرمایهٔ احداث به هزینهٔ سالانه (ضریب CRF) و تنزیل جریان نقدی در NPV. نرخ بالاتر یعنی سرمایه‌گذاری گران‌تر و طرح‌های کوچک‌تر.",
  construction_years: "مدت ساخت (سال). سرمایه در این مدت خرج می‌شود و منافع پس از آن آغاز می‌شود؛ طولانی‌تر شدن ساخت NPV را کم می‌کند.",
  life_years: "عمر مفید سیلو برای استهلاک سرمایه در CRF؛ هرچه بلندتر، هزینهٔ سالانهٔ احداث کمتر می‌شود.",
  capex_factor: "ضریب کلی هزینهٔ احداث نسبت به مبنا (۱ = بدون تغییر). برای تورم یا گرانی مصالح به‌کار می‌رود؛ مثلاً ۱٫۳ یعنی ۳۰٪ گران‌تر.",
  transport_per_tkm: "هزینهٔ حمل یک تن گندم در یک کیلومتر (میلیون تومان). در هر یال شبکه در تناژ و مسافت ضرب می‌شود.",
  road_factor: "ضریب تبدیل فاصلهٔ خط مستقیم به فاصلهٔ جاده‌ای؛ مثلاً ۱٫۳ یعنی مسیر واقعی ۳۰٪ بلندتر از خط مستقیم است.",
  price_per_t: "قیمت هر تن گندم (میلیون تومان)؛ مبنای ارزش‌گذاری ضایعات.",
  energy_tariff: "قیمت هر کیلووات‌ساعت برق مصرفی بادزن‌های هوادهی و جابه‌جایی (میلیون تومان).",
  unstored_penalty: "جریمهٔ هر تنی که ذخیره نمی‌شود و مستقیم به مقصد می‌رود (م.ت./تن)؛ نمایندهٔ هزینهٔ فشار اوج فصل و افت کیفیت. هرچه بزرگ‌تر باشد، احداث سیلو مطلوب‌تر می‌شود.",
  open_loss_frac: "کسر ضایعات محصول در فضای باز یا انبار غیرمکانیزه (مثلاً ۰٫۰۳ یعنی ۳٪ تناژ از بین می‌رود).",
  supply_factor: "ضریب مقیاس خرید همهٔ شهرستان‌ها (۱ = داده پایه)؛ برای سناریوی خشکسالی (کمتر از ۱) یا برداشت بیشتر (بیشتر از ۱).",
  max_link_km: "حداکثر فاصلهٔ مجاز بین شهرستان و سیلو؛ یال‌های بلندتر از آن در مدل وجود ندارند.",
  ef_transport_kg_per_tkm: "کیلوگرم CO₂ به ازای هر تن‌کیلومتر حمل؛ در هدف Z₄ (انتشار) می‌آید.",
  ef_grid_kg_per_kwh: "کیلوگرم CO₂ به ازای هر کیلووات‌ساعت برق شبکه؛ در هدف Z₄ می‌آید.",
};
export const GROUP_DESC: Record<string, string> = {
  turnover: "دفعات گردش سالانه: ظرفیت گردشی هر سیلو = ظرفیت × این عدد؛ یعنی سالانه چند بار پر و خالی می‌شود.",
  capex_per_t: "سرمایهٔ احداث هر تن ظرفیت (میلیون تومان) برای هر نوع سیلو.",
  opex_per_t: "هزینهٔ بهره‌برداری به ازای هر تن عبوری از سیلو (میلیون تومان).",
};

const XB = '<div class="xbar" data-sec><button type="button" data-xp="doc">Word</button><button type="button" data-xp="xls">Excel</button><button type="button" data-xp="pdf">PDF</button></div>';
const XBALL = '<div class="xbar" data-sec data-all><span class="xl">خروجی کل مقدمه:</span><button type="button" data-xp="doc">Word</button><button type="button" data-xp="xls">Excel</button><button type="button" data-xp="pdf">PDF</button></div>';
const txt = (el: Element) => (el.textContent ?? "").replace(/\s+/g, " ").trim();

/** دادهٔ جدولی یک بخش (کارت) برای خروجی: اگر جدول دارد همان، وگرنه ردیف‌های متن */
export function sectionData(card: Element): { title: string; head: string[]; rows: string[][] } {
  const title = txt(card.querySelector("h2") ?? card) || "بخش";
  const tb = card.querySelector("table");
  const items = [...card.querySelectorAll("p,li")].filter((x) => !x.closest("table"));
  if (tb) {
    const rs = [...tb.querySelectorAll("tr")].map((r) => [...r.children].map(txt));
    const head = rs.shift() ?? [];
    return { title, head, rows: items.length ? [...rs] : rs };
  }
  return { title, head: ["متن"], rows: items.map((x) => [txt(x)]) };
}
export function allSections(root: Element): { title: string; head: string[]; rows: string[][] } {
  const rows: string[][] = [];
  root.querySelectorAll(".card").forEach((c) => {
    const d = sectionData(c);
    d.rows.forEach((r) => rows.push([d.title, r.join(" ‏| ")]));
  });
  return { title: "مقدمه", head: ["بخش", "متن"], rows };
}

export function makeContent(A: any) {
  const D = A.data, p = D.p;
  const tot = D.counties.reduce((s: number, c: any) => s + c.supply, 0);
  const nC = D.counties.length, nS = D.sites.length;
  const intro = `${XBALL}<div class="card">${XB}<h2>مقدمه</h2><p class="warnbox">این برنامه نمونهٔ آزمایشی است. داده‌ها فرضی‌اند و فقط عددهای کلی (خرید تضمینی و ظرفیت‌های اسلایدهای ۹ و ۱۰) پشتوانهٔ مستند دارند. نتیجهٔ آن توصیهٔ سرمایه‌گذاری نیست.</p></div>
<div class="grid g2"><div class="card">${XB}<h2>۱. بیان مسئله</h2>
<p>خوزستان یکی از قطب‌های اصلی تولید گندم کشور است. بر اساس گزارش خبرگزاری مهر (۱۴۰۵)، از برداشت دست‌کم ۲٫۲ میلیون تن، حدود ۱٫۷ تا ۱٫۸ میلیون تن خرید تضمینی پیش‌بینی شده بود. دادهٔ پایهٔ برنامه یک سال معمولی با ۱٫۵ میلیون تن خرید (فرضی، نزدیک به میانگین سال‌های اخیر) است. این خرید در بازهٔ کوتاهی پس از برداشت به مراکز خرید می‌رسد. اگر ظرفیت ذخیره‌سازی مکانیزه و کافی نباشد، دو پیامد دارد:</p>
${li(["بخشی از محصول در فضای باز یا انبارهای ضعیف می‌ماند و ضایعات کمّی و افت کیفی (رطوبت، حشره، آفلاتوکسین) پیدا می‌کند.", "حمل‌ونقل در اوج فصل متمرکز می‌شود و هزینهٔ جابه‌جایی و انرژی بالا می‌رود."])}
<p>مسئلهٔ تصمیم: کدام سیلوهای جدید یا تبدیلی، در کدام شهرستان و با چه رده‌ای ساخته شود، و محصول هر شهرستان از کدام سیلو به کدام مقصد برود، تا هم‌زمان چهار هدف کمینه شود: هزینهٔ کل (Z₁)، انرژی (Z₂)، ضایعات (Z₃) و انتشار CO₂ (Z₄).</p>
<p class="note">در داده‌های فعلی: ${nf(nC)} شهرستان، ${nf(nS)} سایت نامزد، مجموع خرید ${nf(Math.round(tot))} تن.</p></div>
<div class="card">${XB}<h2>۲. مرور منابع</h2><p class="note">منابع پایه و شناخته‌شدهٔ روش‌ها؛ مرور سیستماتیک تازه (۲۰۲۰ به بعد) هنوز انجام نشده و در نقشهٔ راه آمده است.</p>
${T(["موضوع", "منبع", "کاربرد"], [
    ["مکان‌یابی تسهیلات و زنجیره تأمین", "Melo, Nickel &amp; Saldanha-da-Gama (2009), EJOR 196", "قالب مدل شبکه‌ای"],
    ["جریان کمینه‌هزینه", "Ahuja, Magnanti &amp; Orlin (1993), Network Flows", "تخصیص دقیق جریان"],
    ["بهینه‌سازی چندهدفه (ε-قید)", "Haimes et al. (1971)", "جبههٔ مرجع MILP"],
    ["NSGA-II", "Deb et al. (2002), IEEE TEVC 6(2)", "جبههٔ پارتو در مرورگر"],
    ["TOPSIS و وزن آنتروپی", "Hwang &amp; Yoon (1981)؛ Shannon (1948)", "انتخاب طرح سازشی"],
    ["هوادهی و نگهداری دانه", "Navarro &amp; Noyes (2002)؛ Shedd (1953)", "انرژی بادزن و ضرایب کیفیت"],
    ["امکان‌سنجی مالی", "NPV، IRR و CRF", "لایهٔ مالی"]])}</div></div>
<div class="grid g2"><div class="card">${XB}<h2>۳. شکاف‌ها</h2><p class="note">برداشت اولیه؛ بدون مرور سیستماتیک.</p>${li(["مطالعه‌های مکان‌یابی سیلو معمولاً فقط هزینه را بهینه می‌کنند و ضایعات و انرژی را در تصمیم نمی‌آورند.", "مدل کیفیت دانه معمولاً جدا از مدل شبکه حل می‌شود؛ اینجا ضرایب کیفیت وارد هزینهٔ هر یال می‌شود.", "ابزار یکپارچه‌ای که داده، نقشه، بهینه‌سازی، حساسیت و سناریو را کنار هم و قابل ویرایش بدهد کم است.", "عدم قطعیت (خشکسالی، تأخیر پروژه، هزینهٔ احداث) کمتر با شمارش «تکرار بازشدن هر سایت» تحلیل شده است.", "داده‌های محلی خوزستان هنوز جمع‌آوری نشده؛ این نسخه فرضی است."])}</div>
<div class="card">${XB}<h2>۴. اهداف پروژه</h2>${li(["ارزیابی ضرورت احداث سیلو در خوزستان (پایلوت) نسبت به وضع بدون پروژه.", "کمینه‌سازی هم‌زمان Z₁ تا Z₄ و تعیین جبههٔ پارتو.", "تعیین سایت‌های پایدار با ۸ سناریو.", "سنجش اقتصادی (NPV، IRR، بازگشت) و حساسیت.", "ساخت ابزار قابل ویرایش که با داده واقعی دوباره اجرا شود."])}</div></div>
<div class="card">${XB}<h2>۴ب. منشأ ضرایب و آنچه هنوز تأیید نشده</h2>${T(["مورد", "منشأ", "وضعیت"], [
      ["زمان انبارداری ایمن گندم", "Fraser &amp; Muir (1981)", "[م] معادله از مرور ثانویه بازبینی شد"],
      ["قیمت گندم ۱۴۰۵", "خرید تضمینی ۴۹٬۵۰۰ (درجه یک) + بیمه ۶۵۰ تومان/kg", "[م] خبر شهریور ۱۴۰۵"],
      ["انتشار برق شبکه", "lowcarbonpower، ایران ۲۰۲۴: ۴۸۶ g CO₂e/kWh", "[م]"],
      ["افت فشار هوادهی", "Shedd؛ ASABE D272 (a=27000، b=8.77)", "متن استاندارد دیده نشد؛ واسنجی شود"],
      ["دمای sol-air", "ASHRAE؛ کاربرد در Accorsi (2025) و Ronzoni (2025)", "رابطه [م]، مقادیر α، I، φ [ف]"],
      ["LHS و انتخاب فازی", "Sun و همکاران (2025)، Complex &amp; Intelligent Systems", "[م] روش"],
      ["هزینهٔ احداث، بهره‌برداری، حمل، جریمهٔ ذخیره‌نشده", "—", "[ف] نیازمند استعلام محلی؛ اثرگذارترین عدم‌قطعیت‌ها"],
      ["مقالات پیوست پروژه", "بیشتر زنجیرهٔ سرد و مسیریابی", "ضریب کیفیت گندم در سیلو ندارند"]
    ])}</div>
<div class="card">${XB}<h2>۵. روش کار</h2>${T(["گام", "کار", "لایه"], [["۱", "جمع‌آوری یا فرض داده و ویرایش آن", "۳ مفروضات، ۴ ورودی‌ها"], ["۲", "ساخت شبکهٔ شهرستان←سیلو←مقصد و ضرایب کیفیت", "۲ روابط، ۵ فرمول‌بندی"], ["۳", "ارزیابی هر طرح با جریان کمینه‌هزینهٔ دقیق", "۲ روابط"], ["۴", "NSGA-II در مرورگر و ε-قید MILP مرجع", "۱۰ اهداف و سناریوها"], ["۵", "انتخاب طرح با TOPSIS و نمایش روی نقشه", "۹ شبکه، ۶ خروجی‌ها"], ["۶", "حساسیت و سناریو", "۸ حساسیت، ۱۰ سناریوها"], ["۷", "اعتبارسنجی با تست‌های منطق", "۱۳ کد برنامه"]])}</div>`;

  const formulas = `<div class="card"><h2>روابط و فرمول‌های اجراشده در برنامه</h2><p>همان روابطی که تابع <code>ENG.evaluate</code> محاسبه می‌کند؛ همین مدل با HiGHS در Python هم حل می‌شود. [م]=منبع داده، [ف]=فرض، [مش]=مشتق.</p></div>
<div class="grid g2"><div class="card"><h2>چهار هدف</h2><div class="fm">Z<sub>1</sub> = CRF·κ·Σ capex<sub>f</sub>y<sub>f</sub> + Σ x<sub>if</sub>(d<sub>if</sub>c<sub>t</sub> + o<sub>f</sub> + e<sub>f</sub>π<sub>e</sub> + l<sub>f</sub>Pλ) + Σ w<sub>fk</sub>d<sub>fk</sub>c<sub>t</sub> + Σ u<sub>ik</sub>(d<sub>ik</sub>c<sub>t</sub> + π<sub>u</sub> + δPλ)</div>
<div class="fm">Z<sub>2</sub> = Σ x<sub>if</sub> e<sub>f</sub> &nbsp; (kWh)</div><div class="fm">Z<sub>3</sub> = Σ x<sub>if</sub> l<sub>f</sub> + δ Σ u<sub>ik</sub> &nbsp; (تن ضایعات)</div><div class="fm">Z<sub>4</sub> = ε<sub>t</sub> · tkm + ε<sub>g</sub> · Z<sub>2</sub></div></div>
<div class="card"><h2>مدل کیفیت (نسخهٔ ۳)</h2><div class="fm">T<sub>eq,m</sub> = T<sub>air,m</sub> + φ·α·I<sub>m</sub>/h<sub>o</sub></div><div class="fm">T<sub>m</sub> = T<sub>eq,m</sub> + (T<sub>m−1</sub><sup>end</sup> − T<sub>eq,m</sub>)·e<sup>−15/τ</sup> ، T<sub>0</sub> = T<sub>load</sub></div><div class="fm">log<sub>10</sub> t<sub>safe</sub> = 6.234 − 0.2118·M − 0.0527·T &nbsp; (Fraser–Muir 1981)</div><div class="fm">DML<sub>m</sub> = 0.005·30/t<sub>safe</sub> ، l<sub>f</sub> = Σ<sub>m</sub> w<sub>m</sub>[DML<sub>m</sub> + μ<sub>ins</sub>·γ(T<sub>m</sub>;15,32,40)]</div><div class="fm">v = q<sub>s</sub>ρH/60 ، ΔP/L = a·v²/ln(1+bv) ، e<sub>f</sub> = v·A·(ΔP/L)·H·k<sub>p</sub>·h<sub>fan</sub>/(1000η) + e<sub>handling</sub></div><p class="where">در کد: <code>ENG.qualityTables</code>. معادلهٔ زمان ایمن و شکل Shedd منبع‌دارند [م]؛ دما، رطوبت، حشره و حد DML فرضی‌اند [ف] و با دادهٔ دماسنج سیلو باید واسنجی شوند.</p></div></div>
<div class="card"><h2>امکان‌سنجی مالی</h2><div class="fm">κ = (1/c)·Σ<sub>j=0</sub><sup>c−1</sup>(1+r)<sup>c−j−0.5</sup> &nbsp; (بهرهٔ دوران ساخت)</div><div class="fm">NPV = [−κ·Σ capex<sub>f</sub> + B·(1−(1+r)<sup>−n</sup>)/r] / (1+r)<sup>c</sup></div><div class="fm">B = Z<sub>1</sub><sup>0</sup> − (Z<sub>1</sub> − CRF·κ·Σcapex)</div><p>Z<sub>1</sub><sup>0</sup> هزینهٔ سامانه بدون احداث/تبدیل جدید و c مدت ساخت (${nf(p.construction_years)} سال) است. IRR با دوبخشی و دورهٔ بازگشت = c + سرمایه ÷ B.</p><p class="note">همهٔ قیمت‌ها ثابت‌اند و نرخ ${nf(p.interest * 100)}٪ نرخ «واقعی» تلقی می‌شود.</p></div>
<div class="card"><h2>عدم‌قطعیت و انتخاب طرح</h2><div class="fm">x ~ Triangular(min, mode, max) ، نمونه‌گیری مکعب لاتین → توزیع NPV، P(NPV&lt;0)، CVaR<sub>5%</sub></div><div class="fm">λ<sub>i</sub> = Σ<sub>k</sub> w<sub>k</sub>(max f<sub>k</sub> − f<sub>ik</sub>)/(max f<sub>k</sub> − min f<sub>k</sub>)</div><p class="where">در کد: <code>uncertainty.ts</code>. انتخاب فازی λ (Sun و همکاران، 2025) کنار TOPSIS نمایش داده می‌شود.</p></div>`;

  const FLOWCARD = `<div class="card">${XB}<h2>فلو دیاگرام عملیات بهینه‌سازی</h2><p class="note">از ورودی تا طرح انتخابی: دو مسیر حل (مرجع دقیق MILP و NSGA-II در مرورگر) در یک مدل جریان مشترک ارزیابی و سپس ادغام و رتبه‌بندی می‌شوند. خروجی Word/PDF شامل تصویر دیاگرام و جدول گام‌هاست.</p><div class="flowwrap">${flowSvg()}</div><h3>شرح گام‌ها</h3>${T(["گام", "عملیات", "تابع در کد"], FLOW_STEPS)}</div>`;
  const formulation = `<div class="card"><h2>فرمول‌بندی ریاضی مسئله</h2><p>برنامه‌ریزی عدد صحیح مختلط چندهدفه روی شبکهٔ شهرستان←سیلو←مقصد. متغیر دودویی فقط برای گزینه‌های اختیاری (سایت جدید با ردهٔ مشخص یا تبدیل) وجود دارد. با ثابت‌بودن مجموعهٔ سیلوهای باز، مسئله یک جریان کمینه‌هزینهٔ پیوسته می‌شود.</p><div class="fm">min&nbsp; Z(y,x,w,u) = ( Z<sub>1</sub> , Z<sub>2</sub> , Z<sub>3</sub> , Z<sub>4</sub> ) &nbsp; s.t. قیود زیر</div></div>
<div class="grid g2"><div class="card"><h2>مجموعه‌ها، متغیرها و قیود</h2>${T(["نماد", "معنی"], [["i ∈ I", `شهرستان منشأ خرید (${nC})`], ["f ∈ F", "گزینهٔ سیلو: موجود، در دست ساخت، تبدیل یا جدید"], ["k ∈ K", `مقصد: آسیاب یا مرز خروج (${D.dests.length})`], ["y<sub>f</sub> ∈ {0,1}", "احداث/تبدیل گزینهٔ f"], ["x<sub>if</sub>", "تن از شهرستان i به سیلو f"], ["w<sub>fk</sub>", "تن از سیلو f به مقصد k"], ["u<sub>ik</sub>", "تن حمل مستقیم ذخیره‌نشده"]])}
<h3>قیود</h3><div class="fm">Σ<sub>f</sub> x<sub>if</sub> + Σ<sub>k</sub> u<sub>ik</sub> = S<sub>i</sub> &nbsp; (عرضه)</div><div class="fm">Σ<sub>f</sub> w<sub>fk</sub> + Σ<sub>i</sub> u<sub>ik</sub> = D<sub>k</sub> &nbsp; (تقاضا)</div><div class="fm">Σ<sub>i</sub> x<sub>if</sub> = Σ<sub>k</sub> w<sub>fk</sub> ≤ τ<sub>f</sub>·cap<sub>f</sub>·y<sub>f</sub></div><div class="fm">Σ<sub>c∈site s</sub> y<sub>c</sub> ≤ 1 ، d<sub>if</sub> ≤ ${p.max_link_km} km</div></div>
<div class="card"><h2>روش‌های حل</h2><h3>ε-قید (Python/HiGHS)</h3><div class="fm">min Z<sub>1</sub> &nbsp; s.t. &nbsp; Z<sub>3</sub> ≤ ε<sub>3</sub> (یا Z<sub>2</sub> ≤ ε<sub>2</sub>) و قیود مدل</div><h3>NSGA-II (مرورگر)</h3><p>بردار ژن در [0,1]: برای هر سایت نامزد (${nS}) یک ژن (مقدار کم یعنی بدون سیلو، وگرنه ردهٔ سیلو) و برای هر تبدیل یک ژن دودویی‌شده. هر فرد با جریان کمینه‌هزینه ارزیابی می‌شود.</p><ul><li>ظرفیت گردشی = ظرفیت × τ؛ τ بتنی و فلزی ${nf(p.turnover.concrete, 2)} و نیمه‌مکانیزه ${nf(p.turnover.semi, 2)}.</li><li>اگر ظرفیت کافی نباشد، محصول مستقیم با جریمهٔ π<sub>u</sub> = ${nf(p.unstored_penalty, 1)} و افت δ = ${nf(p.open_loss_frac * 100, 1)}٪ حمل می‌شود؛ مسئله همیشه شدنی است.</li></ul></div></div>${FLOWCARD}`;

  const guide = `<div class="card"><h2>راهنما</h2><ol><li><b>مقدمه:</b> بیان مسئله و منابع را بخوانید؛ همهٔ دادهٔ پایه به‌جز ظرفیت‌های اسلایدهای ۹ و ۱۰ فرضی است.</li><li><b>مفروضات:</b> پارامترهای عددی را ویرایش کنید؛ همهٔ طرح‌ها فوراً دوباره قیمت‌گذاری می‌شوند.</li><li><b>ورودی‌ها:</b> سیلوها، انبارها و کاربران را (با توجه به نقش) مدیریت کنید.</li><li><b>خروجی‌ها و نمودارها:</b> مقایسهٔ طرح‌ها و شاخص‌های چهارهدفه.</li><li><b>تحلیل حساسیت:</b> تورنادوی ±۲۰٪ برای طرح انتخابی.</li><li><b>شبکه زنجیره:</b> جریان خرید←سیلو←مقصد روی نقشهٔ خوزستان.</li><li><b>اهداف و سناریوها:</b> ۸ سناریو و اجرای NSGA-II.</li><li><b>دریافت خروجی:</b> ساخت گزارش و دانلود CSV.</li></ol>
<h3>نقش‌ها</h3>${T(["نقش", "دسترسی"], [["مدیر", "همه‌چیز، از جمله مدیریت کاربران"], ["تحلیل‌گر", "ایجاد/ویرایش سیلو و انبار، اجرای بهینه‌سازی، ساخت گزارش؛ بدون حذف و بدون کاربران"], ["بیننده", "فقط مشاهده"]])}</div>
<div class="card">${XB}<h2>واژه‌نامه</h2><p class="note">معنی و مفهوم همهٔ پارامترها، ضرایب، نمادهای فرمول‌ها، شاخص‌ها و اصطلاح‌های روش در این برنامه. «مقدار پایه» از داده خوانده شده و با مقدار پیش‌فرض لایهٔ «مفروضات» یکی است. [م] منبع‌دار، [ف] فرضی، [مش] مشتق.</p><div class="gloss">${T(GLOSSARY_HEAD, glossaryRows(A).map((r) => [r.cat, `<b>${r.sym}</b>`, `<code>${r.key}</code>`, r.mean, r.unit, r.val]))}</div></div>`;

  const code = `<div class="card"><h2>کد برنامه</h2><p>وب‌اپ Vite + React + TypeScript؛ معماری به‌سبک Refine و رابط به‌سبک Ant Design Pro. هستهٔ محاسبه همان موتور برنامهٔ تک‌فایل است.</p>${T(["مسیر", "نقش"], [["src/providers/", "dataProvider (localStorage)، authProvider، accessControlProvider، ماتریس نقش‌ها"], ["src/engine/uncertainty.ts", "مونت‌کارلو (مکعب لاتین)، نقطهٔ سربه‌سر، انتخاب فازی"], ["src/engine/engine.ts", "هستهٔ محاسبه: جریان کمینه‌هزینه، ارزیابی، NSGA-II، TOPSIS، مالی"], ["src/engine/service.ts · store.ts", "لایهٔ سرویس و وضعیت مشترک مفروضات/طرح‌ها"], ["src/pages/", "صفحهٔ هر لایه"], ["src/content.ts", "متن لایه‌های ایستا"], ["tests/logic.test.ts", "تست منطق خالص"], ["services/solver/silo_app/", "مدل MILP مرجع با HiGHS (Python)"]])}
<h3>اجرا</h3><pre class="codeblk" dir="ltr">npm install\nnpm run dev      # http://localhost:5173\nnpm run test     # منطق خالص\nnpm run build    # tsc + vite build</pre></div>`;

  const about = `<div class="card"><h2>درباره برنامه</h2><p style="line-height:2.1">این برنامه توسط دکتر نبی‌اله رازانی - دکترای مکانیک از دانشگاه صنعتی امیرکبیر تهران- طراحی، کدنویسی، پیاده‌سازی و اجرا گردیده است. در این برنامه سعی شده است یک سامانه بهینه‌سازی پویای ارزیابی فنی و اقتصادی احداث سیلو در استان خوزستان در شرایط بهینه‌ هزینه، انرژی، کیفیت و پارامتر زیست‌محیطی انتشار CO₂ طراحی و اجرا شود.</p></div>
<div class="card"><h2>ارتباط با سازنده برنامه</h2><p dir="ltr" style="text-align:right;user-select:all"><a href="mailto:n.razaniemail@gmail.com">n.razaniemail@gmail.com</a></p></div>
<div class="card"><h2>الگو و محدودیت‌ها</h2><p>معماری از Refine و الگوی رابط از Ant Design Pro گرفته شده است. این نسخه اولیه است: داده‌ها فرضی‌اند و جایگزین مطالعهٔ امکان‌سنجی واقعی نیست.</p></div>`;
  return { intro, formulas, formulation, guide, code, about };
}
