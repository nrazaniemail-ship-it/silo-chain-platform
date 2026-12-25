# زنجیره سیلو — وب‌اپ v2.0 (Vite + React + TypeScript)

معماری به‌سبک **Refine** (dataProvider / authProvider / accessControlProvider / resources / routerProvider)
و رابط به‌سبک **Ant Design Pro** (ProLayout، ProTable، ModalForm، ProCard/StatisticCard، نمودار SVG).

## اجرا
```
npm install
npm run dev        # http://localhost:5173
npm run test       # تست منطق خالص (provider، دسترسی، موتور، گزارش)
npm run build      # tsc + vite build
```
ورود آزمایشی: admin@silo.local/admin123 · analyst@silo.local/analyst123 · viewer@silo.local/viewer123

## منوی ۱۴ لایه
۱ مقدمه · ۲ روابط و فرمول‌ها · ۳ مفروضات (ویرایش‌پذیر، بازقیمت‌گذاری همهٔ طرح‌ها) · ۴ ورودی‌ها (شهرستان‌ها، سیلوها، انبارها، کاربران) ·
۵ فرمول‌بندی · ۶ خروجی‌ها · ۷ نمودارها · ۸ تحلیل حساسیت · ۹ شبکه زنجیره · ۱۰ اهداف و سناریوها (+NSGA-II) ·
۱۱ دریافت خروجی (گزارش‌ها/CSV) · ۱۲ راهنما · ۱۳ کد برنامه · ۱۴ درباره برنامه.
متن لایه‌های ایستا در `src/content.ts`، وضعیت مشترک مفروضات/طرح‌ها در `src/engine/store.ts`.

## خروجی جدول‌ها
هر جدول دکمه‌های Word/Excel/PDF دارد (`src/components/ExportButtons.tsx` + `src/lib/xp.js`، بدون وابستگی). ردیف‌های جدول شهرستان‌ها (ورودی‌ها) قابل ویرایش و حذف‌اند و مدل را بازسازی می‌کنند.

## فلو دیاگرام و خروجی بخش‌ها
لایهٔ «فرمول‌بندی» فلو دیاگرام عملیات بهینه‌سازی (`src/flow.ts`) را دارد؛ خروجی PDF/Word شامل تصویر و جدول گام‌هاست. در «مقدمه» هر بخش و کل لایه دکمهٔ Word/Excel/PDF دارد. جدول «مفروضات» ستون توضیحات دارد (`PARAM_DESC` در `src/content.ts`).

## نسخه‌ها (یک مجموعهٔ سازگار)
React 18.3 · antd 5.24 · @ant-design/pro-components 2.8 (پیوسته با antd 5؛ نسخهٔ 3 به antd 6 نیاز دارد) ·
@refinedev/core 5.0 · @refinedev/react-router 2.0 · react-router 7 · Vite 5 · TypeScript 5.7.
`@refinedev/antd` عمداً استفاده نشده (peer آن با antd 5/6 تأیید نشد)؛ هسته headless است و UI با Pro Components.

## ساختار
- `src/providers/` — storage-data-provider (localStorage)، auth-provider، access-control-provider، ماتریس نقش‌ها
- `src/engine/` — هستهٔ محاسباتی (همان موتور برنامهٔ تک‌فایل)، service، reportBuilder
- `src/pages/` — Dashboard، Silos، Warehouses، Users، Reports، Optimize، Login
- `tests/logic.test.ts`

## تعویض با API واقعی
فقط `createStorageDataProvider` را با dataProvider واقعی (REST/GraphQL) و `authProvider` را با JWT/OIDC عوض کنید؛ صفحات تغییر نمی‌کنند.
داده‌ها فرضی [ف] هستند. گذرواژه‌ها در نمونه فقط برای دمو در localStorage‌اند.

## نسخهٔ ۲٫۴ — «توصیه به سرمایه‌گذار» (اهداف و سناریوها)
پاسخ به مسئله: کدام سیلوهای جدید یا تبدیلی، در کدام شهرستان و با چه رده‌ای ساخته شود و محصول هر شهرستان از کدام سیلو به کدام مقصد برود، تا Z₁ (هزینه)، Z₂ (انرژی)، Z₃ (ضایعات) و Z₄ (CO₂) هم‌زمان کمینه شوند.
- منطق در `src/engine/recommend.ts` (ماژول خالص و تست‌شده): طرح‌های غیرمغلوب (پارتو) ← وزن آنتروپی / برابر / دستی ← TOPSIS ← طرح توصیه‌شده.
- شرط پیش‌فرض: فقط طرح‌های با NPV مثبت و دارای حداقل یک سیلوی جدید/تبدیلی.
- خروجی: چهار هدف در برابر «بدون سیلو» و بهترین مقدار، جدول سیلوهای پیشنهادی (شهرستان، رده، سرمایه، بهره‌برداری)، خلاصهٔ محصول هر شهرستان، مسیر شهرستان←سیلو←مقصد، رتبه‌بندی TOPSIS؛ همه با دکمهٔ Word/Excel/PDF.
- اجرای NSGA-II اکنون با طرح‌های موجود بذردهی می‌شود و طرح‌های جدید به توصیه افزوده می‌شوند.
- تست‌ها: ۱۹ تست (تست جدید: غیرمغلوب‌بودن، جمع وزن‌ها، برابری جمع مسیرها با عرضه).
