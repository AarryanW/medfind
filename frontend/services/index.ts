import { api } from "./api-client";
import type {
  AuthResponse,
  BillingRecord,
  CustomerRequest,
  DashboardResponse,
  DemandAnalytics,
  InventoryItem,
  InventoryListResponse,
  Medicine,
  PaginatedResponse,
  PharmacyProfile,
  StockHistoryItem,
  StockItem,
  User,
} from "@/types";

export interface SignupPayload {
  owner_name: string;
  email: string;
  phone_number: string;
  password: string;
  confirm_password: string;
  shop_name: string;
  drug_license_number: string;
  gst_number?: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  latitude: number;
  longitude: number;
}

export interface InventoryCreatePayload {
  medicine_name: string;
  generic_name?: string;
  brand_name?: string;
  manufacturer?: string;
  strength?: string;
  batch_number: string;
  manufacturing_date?: string;
  expiry_date: string;
  quantity: number;
  mrp: number;
  gst: number;
  category?: string;
  prescription_required?: boolean;
  storage_instructions?: string;
  medicine_id?: string;
}

export const authService = {
  signup: (data: SignupPayload) => api.post<AuthResponse>("/auth/signup", data).then((r) => r.data),
  login: (email: string, password: string) =>
    api.post<AuthResponse>("/auth/login", { email, password }).then((r) => r.data),
  logout: () => api.post("/auth/logout").then((r) => r.data),
};

export const dashboardService = {
  getDashboard: () => api.get<DashboardResponse>("/dashboard").then((r) => r.data),
  getAnalytics: () => api.get<DemandAnalytics>("/analytics/demand").then((r) => r.data),
};

export interface ListQueryParams {
  search?: string;
  status?: string;
  page?: number;
  page_size?: number;
  sort_by?: string;
  sort_order?: string;
}

export const inventoryService = {
  list: (params?: ListQueryParams) =>
    api.get<InventoryListResponse>("/inventory", { params }).then((r) => r.data),
  create: (data: InventoryCreatePayload) =>
    api.post<InventoryItem>("/inventory", data).then((r) => r.data),
  update: (id: string, data: Partial<InventoryCreatePayload>) =>
    api.put<InventoryItem>(`/inventory/${id}`, data).then((r) => r.data),
  delete: (id: string) => api.delete(`/inventory/${id}`).then((r) => r.data),
  bulkDelete: (ids: string[]) => api.post("/inventory/bulk-delete", { ids }).then((r) => r.data),
  exportCsv: () => api.get("/inventory/export/csv", { responseType: "blob" }).then((r) => r.data),
};

export const stockService = {
  list: () => api.get<StockItem[]>("/stock").then((r) => r.data),
  history: (params?: Record<string, number>) =>
    api.get<PaginatedResponse<StockHistoryItem>>("/stock/history", { params }).then((r) => r.data),
};

export const billingService = {
  list: (params?: ListQueryParams) =>
    api.get<PaginatedResponse<BillingRecord>>("/billing", { params }).then((r) => r.data),
};

export const requestsService = {
  list: (params?: ListQueryParams) =>
    api.get<PaginatedResponse<CustomerRequest>>("/requests", { params }).then((r) => r.data),
  update: (id: string, status: string) =>
    api.put<CustomerRequest>(`/requests/${id}`, { status }).then((r) => r.data),
};

export const pharmacyService = {
  getProfile: () => api.get<PharmacyProfile>("/pharmacy/profile").then((r) => r.data),
  updateProfile: (data: Partial<PharmacyProfile>) =>
    api.put<PharmacyProfile>("/pharmacy/profile", data).then((r) => r.data),
  searchMedicines: (q: string) =>
    api.get<Medicine[]>("/pharmacy/medicines/search", { params: { q } }).then((r) => r.data),
};

export function persistAuth(response: AuthResponse) {
  localStorage.setItem("medfind_token", response.access_token);
  localStorage.setItem("medfind_user", JSON.stringify(response.user));
}

export function clearAuth() {
  localStorage.removeItem("medfind_token");
  localStorage.removeItem("medfind_user");
}

export function getStoredUser(): User | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem("medfind_user");
  if (!raw) return null;
  try {
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}
