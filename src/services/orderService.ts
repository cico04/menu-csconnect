import { supabase } from "@/integrations/supabase/client";
import type { CartItem, CheckoutData, OrderStatus } from "@/types";

export async function createOrder(
  tenantId: string,
  customerData: CheckoutData,
  items: CartItem[],
  total: number
) {
  // Create customer
  const { data: customer, error: custErr } = await supabase
    .from("customers")
    .insert({
      tenant_id: tenantId,
      name: customerData.name,
      cpf: customerData.cpf,
      phone: customerData.phone,
      address: customerData.address,
    })
    .select()
    .single();
  if (custErr) throw custErr;

  // Create order
  const { data: order, error: orderErr } = await supabase
    .from("orders")
    .insert({
      tenant_id: tenantId,
      customer_id: customer.id,
      total,
      notes: customerData.notes || null,
    })
    .select()
    .single();
  if (orderErr) throw orderErr;

  // Create order items
  const orderItems = items.map(item => ({
    order_id: order.id,
    product_id: item.product.id,
    product_name: item.product.name,
    quantity: item.quantity,
    unit_price: Number(item.product.price),
    subtotal: Number(item.product.price) * item.quantity,
  }));
  const { error: itemsErr } = await supabase.from("order_items").insert(orderItems);
  if (itemsErr) throw itemsErr;

  return order;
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
