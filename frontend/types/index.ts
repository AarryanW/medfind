export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: string;
  pharmacy_id?: string;
  profile_image_url?: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface InventoryItem {
  id: string;
  pharmacy_id: string;
  medicine_id: string;
  medicine_name: string;
  generic_name?: string;
  brand_name?: string;
  manufacturer?: string;
  strength?: string;
  batch_number: string;
  date_added: string;
  manufacturing_date?: string;
  expiry_date: string;
  quantity: number;
  mrp: number;
  gst: number;
  in_stock: boolean;
  status: string;
  updated_at: string;
}

export interface InventoryListResponse {
  items: InventoryItem[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface Medicine {
  id: string;
  name: string;
  generic_name?: string;
  brand_name?: string;
  manufacturer?: string;
  strength?: string;
  category?: string;
  prescription_required: boolean;
  storage_instructions?: string;
}

export interface StockItem {
  id: string;
  inventory_item_id: string;
  medicine_name: string;
  current_quantity: number;
  available_quantity: number;
  reserved_quantity: number;
  low_stock_threshold: number;
  status: string;
  updated_at: string;
}

export interface StockHistoryItem {
  id: string;
  medicine_name: string;
  action_type: string;
  previous_quantity: number;
  updated_quantity: number;
  difference: number;
  updated_by: string;
  remarks?: string;
  created_at: string;
}

export interface BillingRecord {
  id: string;
  invoice_number: string;
  customer_name: string;
  medicines: string;
  quantity: number;
  amount: number;
  payment_method: string;
  status: string;
  created_at: string;
}

export interface CustomerRequest {
  id: string;
  customer_name: string;
  phone_number: string;
  address?: string;
  medicine_name: string;
  brand?: string;
  quantity: number;
  prescription_image_url?: string;
  status: string;
  created_at: string;
}

export interface PharmacyProfile {
  id: string;
  name: string;
  owner_name: string;
  phone: string;
  email: string;
  license_number: string;
  gst_number?: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  latitude: number;
  longitude: number;
  working_hours?: string;
  shop_image_urls: string[];
  license_image_urls: string[];
  verification_doc_urls: string[];
}

export interface DashboardStats {
  total_medicines: number;
  medicines_in_stock: number;
  low_stock_medicines: number;
  out_of_stock_medicines: number;
  todays_requests: number;
  pending_requests: number;
  revenue_summary: number;
  revenue_today: number;
}

export interface Activity {
  id: string;
  action: string;
  entity_type: string;
  entity_id?: string;
  performed_by: string;
  created_at: string;
}

export interface DashboardResponse {
  stats: DashboardStats;
  recent_activities: Activity[];
  revenue_chart: { date: string; revenue: number }[];
}

export interface DemandAnalytics {
  most_searched_medicines: { name: string; count: number }[];
  most_requested_brands: { name: string; count: number }[];
  search_trends: { period: string; count: number }[];
  request_trends: { period: string; count: number }[];
  monthly_demand: { period: string; count: number }[];
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
}

export type InventoryStatus = "In Stock" | "Low Stock" | "Out Of Stock" | "Expired";
export type RequestStatus = "Pending" | "Accepted" | "Rejected" | "Fulfilled";
export type BillingStatus = "Paid" | "Pending" | "Cancelled";
