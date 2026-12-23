import type { AuthProvider } from "@refinedev/core";
import type { AppUser, Role } from "../types.ts";

const KEY = "silo.session";
const USERS = "silo.db.users";

export const safeGet = (k: string): string | null => {
  try { return localStorage.getItem(k); } catch { return null; }
};
export const safeSet = (k: string, v: string) => {
  try { localStorage.setItem(k, v); } catch { /* ignore */ }
};
export const safeDel = (k: string) => {
  try { localStorage.removeItem(k); } catch { /* ignore */ }
};

export interface Session { id: number; name: string; email: string; role: Role }

export function readSession(): Session | null {
  const s = safeGet(KEY);
  if (!s) return null;
  try { return JSON.parse(s) as Session; } catch { return null; }
}
export const currentRole = (): Role | undefined => readSession()?.role;

/** نمونهٔ ساده؛ در تولید باید با API واقعی (JWT/OIDC) جایگزین شود و گذرواژه هرگز در کلاینت نگهداری نشود. */
export const authProvider: AuthProvider = {
  login: async ({ email, password }) => {
    const raw = safeGet(USERS);
    const users: AppUser[] = raw ? JSON.parse(raw) : [];
    const u = users.find((x) => x.email === String(email).trim().toLowerCase() && x.password === password);
    if (!u) return { success: false, error: { name: "ورود ناموفق", message: "ایمیل یا گذرواژه نادرست است" } };
    if (!u.active) return { success: false, error: { name: "حساب غیرفعال", message: "این کاربر غیرفعال شده است" } };
    safeSet(KEY, JSON.stringify({ id: u.id, name: u.name, email: u.email, role: u.role } satisfies Session));
    return { success: true, redirectTo: "/" };
  },
  logout: async () => {
    safeDel(KEY);
    return { success: true, redirectTo: "/login" };
  },
  check: async () => (readSession() ? { authenticated: true } : { authenticated: false, redirectTo: "/login" }),
  getIdentity: async () => readSession(),
  getPermissions: async () => currentRole(),
  onError: async (error) => {
    if ((error as { statusCode?: number })?.statusCode === 401) return { logout: true, redirectTo: "/login" };
    return {};
  },
};
