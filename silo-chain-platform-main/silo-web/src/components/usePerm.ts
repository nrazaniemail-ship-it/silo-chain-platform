import { useCan } from "@refinedev/core";

/** دسترسی رکورد/صفحه با accessControlProvider */
export function usePerm(resource: string, action: string): boolean {
  const q: any = useCan({ resource, action });
  return !!q?.data?.can;
}
