import { supabase } from "@/integrations/supabase/client";
import type { CartItem, CheckoutData, OrderStatus } from "@/types";

export async function createOrder(
  tenantId: string,
  customerData: CheckoutData,
  items: CartItem[],
  _total: number
) {
  // Order totals and item prices are computed server-side from the
  // products table inside the create_order Postgres function. The client
  // only supplies tenant id, customer info, and product ids + quantities.
  const { data, error } = await supabase.rpc("create_order", {
    p_tenant_id: tenantId,
    p_customer: {
      name: customerData.name,
      cpf: customerData.cpf,
      phone: customerData.phone,
      address: customerData.address,
    },
    p_items: items.map(item => ({
      product_id: item.product.id,
      quantity: item.quantity,
    })),
    p_notes: customerData.notes || null,
  });

  if (error) throw error;
  return { id: data as string };
}

export async function getOrders(tenantId: string, startDate?: string, endDate?: string) {
  let query = supabase
    .from("orders")
    .select("*, customers(*), order_items(*)")
    .eq("tenant_id", tenantId)
    .order("created_at", { ascending: false });

  if (startDate) query = query.gte("created_at", startDate);
  if (endDate) query = query.lte("created_at", endDate);

  const { data, error } = await query;
  if (error) throw error;
  return data;
}

export async function updateOrderStatus(orderId: string, status: OrderStatus) {
  const { error } = await supabase.from("orders").update({ status }).eq("id", orderId);
  if (error) throw error;
}

export function generateWhatsAppMessage(
  customerData: CheckoutData,
  items: CartItem[],
  total: number
): string {
  const itemsText = items
    .map(i => `• ${i.quantity}x ${i.product.name} - R$ ${(Number(i.product.price) * i.quantity).toFixed(2)}`)
    .join("\n");

  return encodeURIComponent(
    `🛒 *Novo Pedido*\n\n` +
    `👤 *Cliente:* ${customerData.name}\n` +
    `📄 *CPF:* ${customerData.cpf}\n` +
    `📱 *Telefone:* ${customerData.phone}\n` +
    `📍 *Endereço:* ${customerData.address}\n\n` +
    `📦 *Itens:*\n${itemsText}\n\n` +
    (customerData.notes ? `📝 *Obs:* ${customerData.notes}\n\n` : "") +
    `💰 *Total: R$ ${total.toFixed(2)}*`
  );
}
