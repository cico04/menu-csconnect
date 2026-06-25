
-- 1. Move SECURITY DEFINER helper out of the exposed public schema
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO postgres, service_role;

CREATE OR REPLACE FUNCTION private.is_tenant_owner(_tenant_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.tenants
    WHERE id = _tenant_id AND owner_id = auth.uid()
  );
$$;
REVOKE ALL ON FUNCTION private.is_tenant_owner(uuid) FROM PUBLIC;

-- Recreate all policies that referenced public.is_tenant_owner
DROP POLICY IF EXISTS "Tenant owner can delete delivery zones" ON public.delivery_zones;
DROP POLICY IF EXISTS "Tenant owner can insert delivery zones" ON public.delivery_zones;
DROP POLICY IF EXISTS "Tenant owner can update delivery zones" ON public.delivery_zones;
CREATE POLICY "Tenant owner can delete delivery zones" ON public.delivery_zones
  FOR DELETE TO authenticated USING (private.is_tenant_owner(tenant_id));
CREATE POLICY "Tenant owner can insert delivery zones" ON public.delivery_zones
  FOR INSERT TO authenticated WITH CHECK (private.is_tenant_owner(tenant_id));
CREATE POLICY "Tenant owner can update delivery zones" ON public.delivery_zones
  FOR UPDATE TO authenticated
  USING (private.is_tenant_owner(tenant_id))
  WITH CHECK (private.is_tenant_owner(tenant_id));

DROP POLICY IF EXISTS "Owners can delete products" ON public.products;
DROP POLICY IF EXISTS "Owners can manage products" ON public.products;
DROP POLICY IF EXISTS "Owners can update products" ON public.products;
CREATE POLICY "Owners can delete products" ON public.products
  FOR DELETE TO authenticated USING (private.is_tenant_owner(tenant_id));
CREATE POLICY "Owners can insert products" ON public.products
  FOR INSERT TO authenticated WITH CHECK (private.is_tenant_owner(tenant_id));
CREATE POLICY "Owners can update products" ON public.products
  FOR UPDATE TO authenticated
  USING (private.is_tenant_owner(tenant_id))
  WITH CHECK (private.is_tenant_owner(tenant_id));

DROP POLICY IF EXISTS "Owners can view customers" ON public.customers;
CREATE POLICY "Owners can view customers" ON public.customers
  FOR SELECT TO authenticated USING (private.is_tenant_owner(tenant_id));

DROP POLICY IF EXISTS "Owners can update orders" ON public.orders;
DROP POLICY IF EXISTS "Owners can view orders" ON public.orders;
CREATE POLICY "Owners can update orders" ON public.orders
  FOR UPDATE TO authenticated
  USING (private.is_tenant_owner(tenant_id))
  WITH CHECK (private.is_tenant_owner(tenant_id));
CREATE POLICY "Owners can view orders" ON public.orders
  FOR SELECT TO authenticated USING (private.is_tenant_owner(tenant_id));

DROP POLICY IF EXISTS "Owners can view order items" ON public.order_items;
CREATE POLICY "Owners can view order items" ON public.order_items
  FOR SELECT TO authenticated USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_items.order_id AND private.is_tenant_owner(o.tenant_id)
    )
  );

DROP POLICY IF EXISTS "Owners can delete categories" ON public.categories;
DROP POLICY IF EXISTS "Owners can manage categories" ON public.categories;
DROP POLICY IF EXISTS "Owners can update categories" ON public.categories;
CREATE POLICY "Owners can delete categories" ON public.categories
  FOR DELETE TO authenticated USING (private.is_tenant_owner(tenant_id));
CREATE POLICY "Owners can insert categories" ON public.categories
  FOR INSERT TO authenticated WITH CHECK (private.is_tenant_owner(tenant_id));
CREATE POLICY "Owners can update categories" ON public.categories
  FOR UPDATE TO authenticated
  USING (private.is_tenant_owner(tenant_id))
  WITH CHECK (private.is_tenant_owner(tenant_id));

-- Drop the publicly-exposed function
DROP FUNCTION IF EXISTS public.is_tenant_owner(uuid);

-- 2. Server-side onboarding allowlist
CREATE TABLE IF NOT EXISTS public.allowed_signup_emails (
  email text PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.allowed_signup_emails TO service_role;
ALTER TABLE public.allowed_signup_emails ENABLE ROW LEVEL SECURITY;
-- No client-visible policies; only service_role manages it.

INSERT INTO public.allowed_signup_emails (email)
VALUES ('seuemail@gmail.com'), ('cliente@empresa.com')
ON CONFLICT DO NOTHING;

DROP POLICY IF EXISTS "Owners can insert tenants" ON public.tenants;
DROP POLICY IF EXISTS "Tenant owner can create tenant" ON public.tenants;
CREATE POLICY "Allowed users can create their tenant" ON public.tenants
  FOR INSERT TO authenticated
  WITH CHECK (
    owner_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.allowed_signup_emails a
      WHERE lower(a.email) = lower(auth.jwt() ->> 'email')
    )
  );

-- 3. Server-side order creation (prevents client price manipulation)
DROP POLICY IF EXISTS "Public can create valid orders" ON public.orders;
DROP POLICY IF EXISTS "Public can create valid order items" ON public.order_items;
DROP POLICY IF EXISTS "Public can create customers" ON public.customers;

CREATE OR REPLACE FUNCTION public.create_order(
  p_tenant_id uuid,
  p_customer  jsonb,
  p_items     jsonb,
  p_notes     text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_customer_id uuid;
  v_order_id    uuid;
  v_total       numeric := 0;
  v_item        jsonb;
  v_product     public.products%ROWTYPE;
  v_qty         integer;
BEGIN
  IF p_tenant_id IS NULL THEN RAISE EXCEPTION 'tenant_id required'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.tenants WHERE id = p_tenant_id) THEN
    RAISE EXCEPTION 'invalid tenant';
  END IF;
  IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'order must contain at least one item';
  END IF;

  INSERT INTO public.customers (tenant_id, name, cpf, phone, address)
  VALUES (
    p_tenant_id,
    coalesce(p_customer->>'name',''),
    coalesce(p_customer->>'cpf',''),
    coalesce(p_customer->>'phone',''),
    coalesce(p_customer->>'address','')
  )
  RETURNING id INTO v_customer_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items) LOOP
    v_qty := (v_item->>'quantity')::int;
    IF v_qty IS NULL OR v_qty <= 0 THEN
      RAISE EXCEPTION 'invalid quantity';
    END IF;
    SELECT * INTO v_product FROM public.products
      WHERE id = (v_item->>'product_id')::uuid
        AND tenant_id = p_tenant_id
        AND is_available = true;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'product % not available', v_item->>'product_id';
    END IF;
    v_total := v_total + (v_product.price * v_qty);
  END LOOP;

  INSERT INTO public.orders (tenant_id, customer_id, total, notes, status)
  VALUES (p_tenant_id, v_customer_id, v_total, p_notes, 'pending')
  RETURNING id INTO v_order_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items) LOOP
    v_qty := (v_item->>'quantity')::int;
    SELECT * INTO v_product FROM public.products
      WHERE id = (v_item->>'product_id')::uuid;
    INSERT INTO public.order_items (
      order_id, product_id, product_name, quantity, unit_price, subtotal
    ) VALUES (
      v_order_id, v_product.id, v_product.name, v_qty,
      v_product.price, v_product.price * v_qty
    );
  END LOOP;

  RETURN v_order_id;
END;
$$;
REVOKE ALL ON FUNCTION public.create_order(uuid, jsonb, jsonb, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_order(uuid, jsonb, jsonb, text) TO anon, authenticated;

-- 4. Storage bucket policies
DROP POLICY IF EXISTS "Anyone can view product images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete product images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can update product images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload product images" ON storage.objects;
DROP POLICY IF EXISTS "update logo authenticated" ON storage.objects;
DROP POLICY IF EXISTS "upload logo authenticated" ON storage.objects;
DROP POLICY IF EXISTS "view logo public" ON storage.objects;

-- Buckets stay public so direct file URLs keep working, but we do NOT create
-- a SELECT policy on storage.objects, which blocks listing/enumeration.
CREATE POLICY "Tenant owner can upload product images" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'product-images'
    AND private.is_tenant_owner(((storage.foldername(name))[1])::uuid)
  );
CREATE POLICY "Tenant owner can update product images" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'product-images'
    AND private.is_tenant_owner(((storage.foldername(name))[1])::uuid)
  )
  WITH CHECK (
    bucket_id = 'product-images'
    AND private.is_tenant_owner(((storage.foldername(name))[1])::uuid)
  );
CREATE POLICY "Tenant owner can delete product images" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'product-images'
    AND private.is_tenant_owner(((storage.foldername(name))[1])::uuid)
  );

CREATE POLICY "Tenant owner can upload logo" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'logo'
    AND private.is_tenant_owner(((storage.foldername(name))[1])::uuid)
  );
CREATE POLICY "Tenant owner can update logo" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'logo'
    AND private.is_tenant_owner(((storage.foldername(name))[1])::uuid)
  )
  WITH CHECK (
    bucket_id = 'logo'
    AND private.is_tenant_owner(((storage.foldername(name))[1])::uuid)
  );
CREATE POLICY "Tenant owner can delete logo" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'logo'
    AND private.is_tenant_owner(((storage.foldername(name))[1])::uuid)
  );

-- 5. Hide owner_id from anonymous tenant reads
REVOKE SELECT (owner_id) ON public.tenants FROM anon;
