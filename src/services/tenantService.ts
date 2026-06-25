import { supabase } from "@/integrations/supabase/client";
import type { TenantInsert } from "@/types";

export async function getTenantBySlug(slug: string) {
  // owner_id is intentionally excluded — it is restricted from anon reads
  // at the database layer to avoid leaking auth user ids.
  const { data, error } = await supabase
    .from("tenants")
    .select(`
      id,
      name,
      slug,
      whatsapp,
      description,
      address,
      is_open,
      logo_url,
      ativo,
      theme_color,
      pickup_enabled,
      delivery_enabled,
      delivery_mode,
      flat_delivery_fee,
      created_at,
      updated_at
    `)
    .eq("slug", slug)
    .single();

  if (error) throw error;
  return data;
}

export async function getTenantByOwner(ownerId: string) {
  const { data, error } = await supabase
    .from("tenants")
    .select("*")
    .eq("owner_id", ownerId)
    .single();

  if (error) return null;
  return data;
}

export async function createTenant(tenant: TenantInsert) {
  const { data, error } = await supabase
    .from("tenants")
    .insert(tenant)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateTenant(id: string, updates: Partial<TenantInsert>) {
  const { data, error } = await supabase
    .from("tenants")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;
  return data;
}