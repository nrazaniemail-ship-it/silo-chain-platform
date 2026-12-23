import XP from "../lib/xp.js";

export interface TableData { head: string[]; rows: (string | number)[][] }

/** ساخت و ذخیرهٔ Word / Excel / PDF؛ در صورت وجود svg تصویر دیاگرام هم در PDF و Word می‌آید */
export async function runExport(kind: "doc" | "xls" | "pdf", title: string, d: TableData, svg?: SVGSVGElement | null) {
  const base = XP.fname(title);
  XP._d = d;
  try {
    XP.bar("<span>در حال ساخت فایل…</span>", 4000);
    if (kind === "pdf") XP.save(await XP.pdfFile(title, d, svg ?? null), base + ".pdf", d);
    else if (kind === "xls") XP.save(XP.xlsx(title, d), base + ".xlsx", d);
    else XP.save(XP.docx(title, d, svg ? await XP.png(svg) : null), base + ".docx", d);
  } catch (e) {
    console.error(e);
    XP.bar("<span>ساخت فایل ناموفق بود.</span>");
  }
}
