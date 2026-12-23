export type Role = "admin" | "analyst" | "viewer";

export interface Silo {
  id: number;
  name: string;
  county: string;
  type: "concrete" | "metal" | "semi";
  capacity: number; // تن
  status: "existing" | "candidate" | "selected";
  lat: number;
  lon: number;
  capex?: number; // میلیارد تومان
  note?: string;
}
export interface Warehouse {
  id: number;
  name: string;
  county: string;
  capacity: number; // تن
  kind: "grain" | "flour" | "mixed";
  condition: "good" | "fair" | "poor";
  owner?: string;
}
export interface AppUser {
  id: number;
  name: string;
  email: string;
  password: string;
  role: Role;
  active: boolean;
  createdAt: string;
}
export interface Report {
  id: number;
  title: string;
  kind: "plan" | "scenario" | "inventory";
  createdAt: string;
  author: string;
  summary: Record<string, number | string>;
  rows: Record<string, number | string>[];
}
export interface County {
  id: number; n: string; zone: string; supply: number; conc: number; metal: number; semi: number; uc: number; lat: number; lon: number;
}
export type ResourceName = "silos" | "warehouses" | "users" | "reports" | "counties";
