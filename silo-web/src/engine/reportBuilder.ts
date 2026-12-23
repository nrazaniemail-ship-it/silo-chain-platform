import type { Report } from "../types.ts";

export function toCsv(rows: Record<string, number | string>[]): string {
  if (!rows.length) return "";
  const cols = Object.keys(rows[0]);
  const esc = (v: unknown) => {
    const s = String(v ?? "");
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return "\ufeff" + [cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c])).join(","))].join("\n");
}

export function inventoryReport(silos: any[], warehouses: any[], author: string, id = 0): Omit<Report, "id"> {
  const byCounty: Record<string, { silo: number; wh: number }> = {};
  silos.forEach((s) => { (byCounty[s.county] ||= { silo: 0, wh: 0 }).silo += s.capacity; });
  warehouses.forEach((w) => { (byCounty[w.county] ||= { silo: 0, wh: 0 }).wh += w.capacity; });
  const rows = Object.entries(byCounty).map(([county, v]) => ({
    "شهرستان": county, "ظرفیت سیلو (t)": v.silo, "ظرفیت انبار (t)": v.wh, "جمع (t)": v.silo + v.wh,
  }));
  return {
    title: "گزارش ظرفیت ذخیره‌سازی به تفکیک شهرستان", kind: "inventory",
    createdAt: new Date().toISOString().slice(0, 10), author,
    summary: {
      "تعداد سیلو": silos.length, "تعداد انبار": warehouses.length,
      "جمع ظرفیت سیلو (t)": silos.reduce((s, x) => s + x.capacity, 0),
      "جمع ظرفیت انبار (t)": warehouses.reduce((s, x) => s + x.capacity, 0),
    },
    rows,
  };
}
