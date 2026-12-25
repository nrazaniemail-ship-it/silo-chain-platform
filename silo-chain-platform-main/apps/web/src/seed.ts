import data from "./data/app_data.json";
import type { AppUser, Report, Silo, Warehouse } from "./types";

const TYPES = (data as any).data.classes as { typ: Silo["type"]; cap: number }[];
const sites = (data as any).data.sites as { c: string; k: number; lat: number; lon: number; on: boolean }[];
const counties = (data as any).data.counties as { n: string; lat: number; lon: number; semi: number; metal: number; conc: number }[];

export function seedSilos(): Silo[] {
  return sites.map((s, i) => {
    const cls = TYPES[s.k] ?? TYPES[0];
    return {
      id: i + 1,
      name: `سیلوی ${s.c} (${cls.typ === "metal" ? "فلزی" : "بتنی"} ${cls.cap / 1000}k)`,
      county: s.c,
      type: cls.typ,
      capacity: cls.cap,
      status: s.on ? "candidate" : "candidate",
      lat: s.lat,
      lon: s.lon,
      note: "داده فرضی [ف] — جایگزین با داده واقعی",
    };
  });
}
export function seedCounties() {
  return counties.map((c, i) => ({ ...(c as any), id: i + 1 }));
}
export function seedWarehouses(): Warehouse[] {
  return counties.slice(0, 12).map((c, i) => ({
    id: i + 1,
    name: `انبار ${c.n}`,
    county: c.n,
    capacity: 3000 + ((i * 1700) % 9000),
    kind: (["grain", "flour", "mixed"] as const)[i % 3],
    condition: (["good", "fair", "poor"] as const)[(i * 7) % 3],
    owner: i % 2 ? "بخش خصوصی" : "دولتی",
  }));
}
export function seedUsers(): AppUser[] {
  const d = "2026-12-01";
  return [
    { id: 1, name: "مدیر سامانه", email: "admin@silo.local", password: "admin123", role: "admin", active: true, createdAt: d },
    { id: 2, name: "تحلیل‌گر", email: "analyst@silo.local", password: "analyst123", role: "analyst", active: true, createdAt: d },
    { id: 3, name: "بیننده", email: "viewer@silo.local", password: "viewer123", role: "viewer", active: true, createdAt: d },
  ];
}
export const seedReports = (): Report[] => [];
