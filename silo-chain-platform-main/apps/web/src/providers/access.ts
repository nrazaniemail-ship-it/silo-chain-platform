import type { ResourceName, Role } from "../types.ts";

export type Action = "list" | "show" | "create" | "edit" | "delete" | "export";

/** ماتریس دسترسی نقش‌ها (الگوی accessControlProvider در Refine) */
const MATRIX: Record<Role, Partial<Record<ResourceName | "dashboard" | "optimize", Action[]>>> = {
  admin: {
    dashboard: ["list"], optimize: ["list", "create"],
    silos: ["list", "show", "create", "edit", "delete", "export"],
    warehouses: ["list", "show", "create", "edit", "delete", "export"],
    users: ["list", "show", "create", "edit", "delete"],
    counties: ["list", "show", "create", "edit", "delete", "export"],
    reports: ["list", "show", "create", "edit", "delete", "export"],
  },
  analyst: {
    dashboard: ["list"], optimize: ["list", "create"],
    counties: ["list", "show", "create", "edit", "export"],
    silos: ["list", "show", "create", "edit", "export"],
    warehouses: ["list", "show", "create", "edit", "export"],
    reports: ["list", "show", "create", "export"],
  },
  viewer: {
    dashboard: ["list"], optimize: ["list"],
    counties: ["list", "show"], silos: ["list", "show"], warehouses: ["list", "show"], reports: ["list", "show"],
  },
};

export function can(role: Role | undefined, resource: string | undefined, action: string): boolean {
  if (!role || !resource) return false;
  const list = (MATRIX[role] as Record<string, Action[] | undefined>)[resource];
  return !!list && list.includes(action as Action);
}
