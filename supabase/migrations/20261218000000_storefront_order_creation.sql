
-- AURELIS: secure, atomic storefront order creation.
-- Additive migration: existing orders and order items are preserved.

ALTER TABLE public.order_items
  ADD COLUMN IF NOT EXISTS variant_id uuid
    REFERENCES public.product_variants(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS variant_name text;

CREATE INDEX IF NOT EXISTS order_items_variant_id_idx
  ON public.order_items(variant_id);

CREATE OR REPLACE FUNCTION public.create_storefront_order(
  p_customer_name text,
  p_customer_phone text,
  p_customer_email text,
  p_delivery_address text,
  p_district_name text,
  p_district_id integer,
  p_police_station_name text,
  p_police_station_id integer,
  p_delivery_method text,
  p_payment_method text,
  p_customer_note text,
  p_items jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_product public.products%ROWTYPE;
  v_variant public.product_variants%ROWTYPE;
  v_item jsonb;
  v_order_id uuid;
  v_order_number text;
  v_product_id uuid;
  v_variant_id uuid;
  v_quantity integer;
  v_unit_price bigint;
  v_line_total bigint;
  v_subtotal bigint := 0;
  v_delivery_fee bigint := 0;
  v_total bigint;
  v_variant_name text;
  v_sku text;
  v_has_active_variants boolean;
  v_now timestamptz := now();
BEGIN
  -- Validate customer details.
  IF length(trim(coalesce(p_customer_name, ''))) < 2
     OR length(trim(p_customer_name)) > 120 THEN
    RAISE EXCEPTION 'Please enter a valid customer name.';
  END IF;

  IF p_customer_phone !~ '^01[0-9]{9}$' THEN
    RAISE EXCEPTION 'Please enter a valid Bangladesh mobile number.';
  END IF;

  IF length(trim(coalesce(p_customer_email, ''))) > 254
     OR p_customer_email !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$' THEN
    RAISE EXCEPTION 'Please enter a valid email address.';
  END IF;

  IF length(trim(coalesce(p_delivery_address, ''))) < 5
     OR length(p_delivery_address) > 1000 THEN
    RAISE EXCEPTION 'Please enter a valid delivery address.';
  END IF;

  IF length(trim(coalesce(p_district_name, ''))) = 0
     OR length(trim(coalesce(p_police_station_name, ''))) = 0
     OR p_district_id IS NULL OR p_district_id <= 0
     OR p_police_station_id IS NULL OR p_police_station_id <= 0 THEN
    RAISE EXCEPTION 'Please select a valid delivery destination.';
  END IF;

  IF p_delivery_method NOT IN ('standard', 'express') THEN
    RAISE EXCEPTION 'Invalid delivery method.';
  END IF;

  IF p_payment_method NOT IN ('cod', 'bkash', 'nagad', 'bank_transfer') THEN
    RAISE EXCEPTION 'Invalid payment method.';
  END IF;

  IF jsonb_typeof(p_items) IS DISTINCT FROM 'array'
     OR jsonb_array_length(p_items) < 1
     OR jsonb_array_length(p_items) > 50 THEN
    RAISE EXCEPTION 'Your shopping bag is empty or contains too many items.';
  END IF;

  -- Generate the order number on the server.
  v_order_number :=
    'AUR-' || to_char(v_now, 'YYYYMMDD') || '-' ||
    upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));

  INSERT INTO public.orders (
    order_number,
    customer_name,
    customer_phone,
    customer_email,
    delivery_address,
    district_name,
    district_id,
    police_station_name,
    police_station_id,
    delivery_method,
    payment_method,
    order_status,
    payment_status,
    subtotal_paisa,
    delivery_fee_paisa,
    discount_paisa,
    total_paisa,
    customer_note
  )
  VALUES (
    v_order_number,
    trim(p_customer_name),
    trim(p_customer_phone),
    lower(trim(p_customer_email)),
    trim(p_delivery_address),
    trim(p_district_name),
    p_district_id,
    trim(p_police_station_name),
    p_police_station_id,
    p_delivery_method,
    p_payment_method,
    'pending',
    CASE WHEN p_payment_method = 'cod' THEN 'unpaid' ELSE 'pending' END,
    0,
    0,
    0,
    0,
    nullif(trim(coalesce(p_customer_note, '')), '')
  )
  RETURNING id INTO v_order_id;

  -- Lock products and variants and calculate all prices from the database.
  FOR v_item IN SELECT value FROM jsonb_array_elements(p_items)
  LOOP
    IF coalesce(v_item->>'productId', '') !~*
       '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
      RAISE EXCEPTION 'Invalid product in shopping bag.';
    END IF;

    v_product_id := (v_item->>'productId')::uuid;

    IF coalesce(v_item->>'quantity', '') !~ '^[0-9]+$' THEN
      RAISE EXCEPTION 'Invalid product quantity.';
    END IF;

    v_quantity := (v_item->>'quantity')::integer;

    IF v_quantity < 1 OR v_quantity > 10 THEN
      RAISE EXCEPTION 'Product quantity must be between 1 and 10.';
    END IF;

    SELECT *
      INTO v_product
      FROM public.products
     WHERE id = v_product_id
       AND is_published = true
       AND (publish_at IS NULL OR publish_at <= v_now)
     FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'A product in your bag is no longer available.';
    END IF;

    SELECT EXISTS (
      SELECT 1
        FROM public.product_variants
       WHERE product_id = v_product.id
         AND is_active = true
    ) INTO v_has_active_variants;

    v_variant_id := null;
    v_variant_name := null;
    v_sku := v_product.sku;

    IF nullif(v_item->>'variantId', '') IS NOT NULL THEN
      IF v_item->>'variantId' !~*
         '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
        RAISE EXCEPTION 'Invalid product variant.';
      END IF;

      v_variant_id := (v_item->>'variantId')::uuid;

      SELECT *
        INTO v_variant
        FROM public.product_variants
       WHERE id = v_variant_id
         AND product_id = v_product.id
         AND is_active = true
       FOR UPDATE;

      IF NOT FOUND THEN
        RAISE EXCEPTION 'A selected product option is no longer available.';
      END IF;

      v_variant_name := v_variant.variant_name;
      v_sku := coalesce(v_variant.sku, v_product.sku);

      v_unit_price := coalesce(
        v_variant.price_paisa,
        CASE
          WHEN v_product.sale_price_paisa IS NOT NULL
           AND (v_product.sale_starts_at IS NULL OR v_product.sale_starts_at <= v_now)
           AND (v_product.sale_ends_at IS NULL OR v_product.sale_ends_at > v_now)
          THEN v_product.sale_price_paisa
          ELSE v_product.price_paisa
        END
      );

      IF NOT v_product.allow_backorder
         AND v_variant.stock_quantity < v_quantity THEN
        RAISE EXCEPTION 'Insufficient stock for % (%).',
          v_product.name, v_variant.variant_name;
      END IF;

      UPDATE public.product_variants
         SET stock_quantity = greatest(0, stock_quantity - v_quantity)
       WHERE id = v_variant.id;

    ELSE
      IF v_has_active_variants THEN
        RAISE EXCEPTION 'Please select an option for %.', v_product.name;
      END IF;

      v_unit_price := CASE
        WHEN v_product.sale_price_paisa IS NOT NULL
         AND (v_product.sale_starts_at IS NULL OR v_product.sale_starts_at <= v_now)
         AND (v_product.sale_ends_at IS NULL OR v_product.sale_ends_at > v_now)
        THEN v_product.sale_price_paisa
        ELSE v_product.price_paisa
      END;

      IF NOT v_product.allow_backorder
         AND v_product.stock_quantity < v_quantity THEN
        RAISE EXCEPTION 'Insufficient stock for %.', v_product.name;
      END IF;

      UPDATE public.products
         SET stock_quantity = greatest(0, stock_quantity - v_quantity)
       WHERE id = v_product.id;
    END IF;

    IF v_unit_price IS NULL OR v_unit_price < 0 THEN
      RAISE EXCEPTION 'Invalid price for %.', v_product.name;
    END IF;

    v_line_total := v_unit_price * v_quantity;
    v_subtotal := v_subtotal + v_line_total;

    INSERT INTO public.order_items (
      order_id,
      product_id,
      variant_id,
      variant_name,
      product_name,
      product_sku,
      product_image_url,
      quantity,
      unit_price_paisa,
      line_total_paisa
    )
    VALUES (
      v_order_id,
      v_product.id,
      v_variant_id,
      v_variant_name,
      v_product.name,
      v_sku,
      v_product.image_url,
      v_quantity,
      v_unit_price,
      v_line_total
    );
  END LOOP;

  v_total := v_subtotal + v_delivery_fee;

  UPDATE public.orders
     SET subtotal_paisa = v_subtotal,
         delivery_fee_paisa = v_delivery_fee,
         total_paisa = v_total
   WHERE id = v_order_id;

  RETURN jsonb_build_object(
    'success', true,
    'order_id', v_order_id,
    'order_number', v_order_number,
    'subtotal_paisa', v_subtotal,
    'delivery_fee_paisa', v_delivery_fee,
    'total_paisa', v_total,
    'payment_status',
      CASE WHEN p_payment_method = 'cod' THEN 'unpaid' ELSE 'pending' END
  );
END;
$$;

-- This function must only be callable by the server-side service role.
REVOKE ALL ON FUNCTION public.create_storefront_order(
  text, text, text, text, text, integer, text, integer,
  text, text, text, jsonb
) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.create_storefront_order(
  text, text, text, text, text, integer, text, integer,
  text, text, text, jsonb
) TO service_role;
