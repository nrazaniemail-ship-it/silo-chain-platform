import type { BaseRecord, CrudFilter, CrudSort, DataProvider } from "@refinedev/core";
import { safeGet, safeSet } from "./auth-provider.ts";

type Row = BaseRecord & { id: number };
export type Seeds = Record<string, () => Row[]>;

const get = (o: any, f: string) => f.split(".").reduce((a, k) => (a == null ? a : a[k]), o);

export function matchFilter(row: any, f: CrudFilter): boolean {
  if ("field" in f === false) {
    const subs = (f as any).value as CrudFilter[];
    return (f as any).operator === "or" ? subs.some((s) => matchFilter(row, s)) : subs.every((s) => matchFilter(row, s));
  }
  const v = get(row, (f as any).field), x = (f as any).value;
  const s = String(v ?? "").toLowerCase(), q = String(x ?? "").toLowerCase();
  switch ((f as any).operator) {
    case "eq": return v === x || s === q;
    case "ne": return !(v === x || s === q);
    case "contains": case "containss": return s.includes(q);
    case "ncontains": case "ncontainss": return !s.includes(q);
    case "startswith": return s.startsWith(q);
    case "endswith": return s.endsWith(q);
    case "gt": return v > x;
    case "gte": return v >= x;
    case "lt": return v < x;
    case "lte": return v <= x;
    case "in": return Array.isArray(x) && x.some((y) => y === v || String(y) === String(v));
    case "nin": return Array.isArray(x) && !x.some((y) => y === v || String(y) === String(v));
    case "between": return Array.isArray(x) && v >= x[0] && v <= x[1];
    case "null": return v == null;
    case "nnull": return v != null;
    default: return true;
  }
}

export function sortRows<T>(rows: T[], sorters?: CrudSort[]): T[] {
  if (!sorters?.length) return rows;
  return [...rows].sort((a, b) => {
    for (const s of sorters) {
      const x = get(a, s.field), y = get(b, s.field);
      if (x === y) continue;
      const c = typeof x === "number" && typeof y === "number" ? x - y : String(x ?? "").localeCompare(String(y ?? ""), "fa");
      return s.order === "desc" ? -c : c;
    }
    return 0;
  });
}

/** dataProvider محلی (localStorage). همان قرارداد Refine: با یک REST/GraphQL واقعی عوض می‌شود. */
export function createStorageDataProvider(seeds: Seeds, prefix = "silo.db."): DataProvider {
  const load = (r: string): Row[] => {
    const raw = safeGet(prefix + r);
    if (raw) { try { return JSON.parse(raw); } catch { /* reseed */ } }
    const init = seeds[r] ? seeds[r]() : [];
    safeSet(prefix + r, JSON.stringify(init));
    return init;
  };
  const save = (r: string, rows: Row[]) => safeSet(prefix + r, JSON.stringify(rows));
  Object.keys(seeds).forEach(load); // ریشه‌دار کردن داده‌ها (لازم برای ورود)

  return {
    getApiUrl: () => "local://storage",
    getList: async ({ resource, pagination, filters, sorters }: any) => {
      let rows = load(resource);
      if (filters?.length) rows = rows.filter((r) => filters.every((f: CrudFilter) => matchFilter(r, f)));
      rows = sortRows(rows, sorters);
      const total = rows.length;
      if (pagination?.mode !== "off") {
        const size = pagination?.pageSize ?? 10, cur = pagination?.currentPage ?? 1;
        rows = rows.slice((cur - 1) * size, cur * size);
      }
      return { data: rows as any, total };
    },
    getOne: async ({ resource, id }: any) => {
      const r = load(resource).find((x) => String(x.id) === String(id));
      if (!r) throw { statusCode: 404, message: "یافت نشد" };
      return { data: r as any };
    },
    getMany: async ({ resource, ids }: any) => ({
      data: load(resource).filter((x) => ids.map(String).includes(String(x.id))) as any,
    }),
    create: async ({ resource, variables }: any) => {
      const rows = load(resource);
      const id = rows.reduce((m, r) => Math.max(m, r.id), 0) + 1;
      const row = { ...variables, id };
      save(resource, [...rows, row]);
      return { data: row as any };
    },
    update: async ({ resource, id, variables }: any) => {
      const rows = load(resource);
      const i = rows.findIndex((x) => String(x.id) === String(id));
      if (i < 0) throw { statusCode: 404, message: "یافت نشد" };
      rows[i] = { ...rows[i], ...variables, id: rows[i].id };
      save(resource, rows);
      return { data: rows[i] as any };
    },
    deleteOne: async ({ resource, id }: any) => {
      const rows = load(resource);
      const r = rows.find((x) => String(x.id) === String(id));
      if (!r) throw { statusCode: 404, message: "یافت نشد" };
      save(resource, rows.filter((x) => x !== r));
      return { data: r as any };
    },
  } as DataProvider;
}
