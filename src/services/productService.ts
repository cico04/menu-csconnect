import { supabase } from "@/integrations/supabase/client";
import type { CategoryInsert, ProductInsert } from "@/types";

// Categories
export async function getCategories(tenantId: string) {
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .eq("tenant_id", tenantId)
    .order("sort_order");
  if (error) throw error;
  return data;
}

export async function createCategory(category: CategoryInsert) {
  const { data, error } = await supabase.from("categories").insert(category).select().single();
  if (error) throw error;
  return data;
}

export async function updateCategory(id: string, updates: Partial<CategoryInsert>) {
  const { data, error } = await supabase.from("categories").update(updates).eq("id", id).select().single();
  if (error) throw error;
  return data;
}

export async function deleteCategory(id: string) {
  const { error } = await supabase.from("categories").delete().eq("id", id);
  if (error) throw error;
}

// Products
export async function getProducts(tenantId: string) {
  const { data, error } = await supabase
    .from("products")
    .select("*, categories(name)")
    .eq("tenant_id", tenantId)
    .order("sort_order");
  if (error) throw error;
  return data;
}

export async function getAvailableProducts(tenantId: string) {
  const { data, error } = await supabase
    .from("products")
    .select("*, categories(name)")
    .eq("tenant_id", tenantId)
    .eq("is_available", true)
    .order("sort_order");
  if (error) throw error;
  return data;
}

export async function createProduct(product: ProductInsert) {
  const { data, error } = await supabase.from("products").insert(product).select().single();
  if (error) throw error;
  return data;
}

export async function updateProduct(id: string, updates: Partial<ProductInsert>) {
  const { data, error } = await supabase.from("products").update(updates).eq("id", id).select().single();
  if (error) throw error;
  return data;
}

export async function deleteProduct(id: string) {
  const { error } = await supabase.from("products").delete().eq("id", id);
  if (error) throw error;
}

export async function uploadProductImage(file: File, tenantId: string) {
  const ext = file.name.split('.').pop();
  const path = `${tenantId}/${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from("product-images").upload(path, file);
  if (error) throw error;
  const { data } = supabase.storage.from("product-images").getPublicUrl(path);
  return data.publicUrl;
}
