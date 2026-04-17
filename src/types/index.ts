import type { Database } from "@/integrations/supabase/types";

type Tables = Database["public"]["Tables"];

export type Tenant = Tables["tenants"]["Row"];
export type TenantInsert = Tables["tenants"]["Insert"];
export type Category = Tables["categories"]["Row"];
export type CategoryInsert = Tables["categories"]["Insert"];
export type Product = Tables["products"]["Row"];
export type ProductInsert = Tables["products"]["Insert"];
export type Customer = Tables["customers"]["Row"];
export type CustomerInsert = Tables["customers"]["Insert"];
export type Order = Tables["orders"]["Row"];
export type OrderInsert = Tables["orders"]["Insert"];
export type OrderItem = Tables["order_items"]["Row"];
export type OrderItemInsert = Tables["order_items"]["Insert"];
export type DeliveryZone = Tables["delivery_zones"]["Row"];
export type DeliveryZoneInsert = Tables["delivery_zones"]["Insert"];

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface CheckoutData {
  name: string;
  cpf: string;
  phone: string;
  address: string;
  number: string;
  complement: string;
  notes?: string;
}

export type OrderStatus = "pending" | "confirmed" | "preparing" | "delivered" | "cancelled";

export interface DashboardStats {
  totalSales: number;
  completedOrders: number;
  cancelledOrders: number;
  revenue: number;
  avgTicket: number;
}
