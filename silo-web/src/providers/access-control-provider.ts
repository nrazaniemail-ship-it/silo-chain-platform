import type { AccessControlProvider } from "@refinedev/core";
import { can } from "./access.ts";
import { currentRole } from "./auth-provider.ts";

export const accessControlProvider: AccessControlProvider = {
  can: async ({ resource, action }) => {
    const ok = can(currentRole(), resource, action);
    return ok ? { can: true } : { can: false, reason: "دسترسی غیرمجاز برای نقش فعلی" };
  },
  options: { buttons: { enableAccessControl: true, hideIfUnauthorized: false } },
};
