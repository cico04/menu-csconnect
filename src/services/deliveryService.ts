import { supabase } from "@/integrations/supabase/client";
import type { DeliveryZoneInsert } from "@/types";

export async function getDeliveryZonesByTenant(tenantId: string) {
  const { data, error } = await supabase
    .from("delivery_zones")
    .select("*")
    .eq("tenant_id", tenantId)
    .eq("active", true)
    .order("sort_order", { ascending: true });

  if (error) throw error;
  return data;
}

export async function createDeliveryZone(zone: DeliveryZoneInsert) {
  const { data, error } = await supabase
    .from("delivery_zones")
    .insert(zone)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateDeliveryZone(
  id: string,
  updates: Partial<DeliveryZoneInsert>
) {
  const { data, error } = await supabase
    .from("delivery_zones")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteDeliveryZone(id: string) {
  const { error } = await supabase
    .from("delivery_zones")
    .delete()
    .eq("id", id);

  if (error) throw error;
}