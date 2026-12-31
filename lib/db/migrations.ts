/**
 * نسخه‌های ساختار پایگاه‌داده (PostgreSQL / PGlite).
 * هر تغییر ساختاری باید در قالب یک migration جدید با شناسه یکتا اضافه شود؛
 * migrationهای قبلی هرگز ویرایش نمی‌شوند.
 */
export type Migration = {
  id: string;
  sql: string;
};

export const MIGRATIONS: Migration[] = [
  {
    id: "0001_phase0_phase1_core",
    sql: /* sql */ `
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL,
        phone TEXT,
        password_hash TEXT NOT NULL,
        name_fa TEXT NOT NULL,
        name_en TEXT NOT NULL,
        initials_fa TEXT NOT NULL DEFAULT '',
        initials_en TEXT NOT NULL DEFAULT '',
        roles TEXT[] NOT NULL DEFAULT ARRAY['buyer']::TEXT[],
        level TEXT NOT NULL DEFAULT 'basic' CHECK (level IN ('basic', 'pro', 'vip')),
        wallet BIGINT NOT NULL DEFAULT 0,
        monthly_income BIGINT NOT NULL DEFAULT 0,
        points INTEGER NOT NULL DEFAULT 0,
        rank_fa TEXT NOT NULL DEFAULT '',
        rank_en TEXT NOT NULL DEFAULT '',
        orders_count INTEGER NOT NULL DEFAULT 0,
        avatar_tone TEXT NOT NULL DEFAULT 'brand' CHECK (avatar_tone IN ('brand', 'amber', 'ink')),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_uq ON users (LOWER(email));
      CREATE UNIQUE INDEX IF NOT EXISTS users_phone_uq ON users (phone) WHERE phone IS NOT NULL;

      CREATE TABLE IF NOT EXISTS sessions (
        token_hash TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        expires_at TIMESTAMPTZ NOT NULL,
        last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        ip TEXT,
        user_agent TEXT
      );
      CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON sessions (user_id);
      CREATE INDEX IF NOT EXISTS sessions_expires_at_idx ON sessions (expires_at);

      CREATE TABLE IF NOT EXISTS seller_profiles (
        user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        display_name_fa TEXT NOT NULL,
        display_name_en TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'suspended')),
        commission_rate NUMERIC(5, 2) NOT NULL DEFAULT 15.00 CHECK (commission_rate >= 0 AND commission_rate <= 100),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS categories (
        id TEXT PRIMARY KEY,
        label_fa TEXT NOT NULL,
        label_en TEXT NOT NULL,
        short_label_fa TEXT NOT NULL,
        short_label_en TEXT NOT NULL,
        description_fa TEXT NOT NULL DEFAULT '',
        description_en TEXT NOT NULL DEFAULT '',
        icon TEXT NOT NULL,
        tint TEXT NOT NULL,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS products (
        id TEXT PRIMARY KEY,
        category_id TEXT NOT NULL REFERENCES categories(id),
        seller_id TEXT NOT NULL REFERENCES users(id),
        name_fa TEXT NOT NULL,
        name_en TEXT NOT NULL,
        tagline_fa TEXT NOT NULL DEFAULT '',
        tagline_en TEXT NOT NULL DEFAULT '',
        description_fa TEXT NOT NULL DEFAULT '',
        description_en TEXT NOT NULL DEFAULT '',
        price BIGINT NOT NULL CHECK (price >= 0),
        compare_at_price BIGINT CHECK (compare_at_price IS NULL OR compare_at_price > price),
        unit TEXT NOT NULL DEFAULT 'one-time' CHECK (unit IN ('one-time', 'monthly')),
        delivery TEXT[] NOT NULL DEFAULT ARRAY['file']::TEXT[],
        badge_text_fa TEXT,
        badge_text_en TEXT,
        badge_tone TEXT CHECK (badge_tone IS NULL OR badge_tone IN ('accent', 'brand', 'danger', 'neutral')),
        rating NUMERIC(3, 2) NOT NULL DEFAULT 0 CHECK (rating >= 0 AND rating <= 5),
        sales_count INTEGER NOT NULL DEFAULT 0 CHECK (sales_count >= 0),
        version TEXT NOT NULL DEFAULT 'v1.0.0',
        icon TEXT NOT NULL DEFAULT 'Box',
        tint TEXT NOT NULL DEFAULT 'emerald',
        tags JSONB NOT NULL DEFAULT '[]'::JSONB,
        features JSONB NOT NULL DEFAULT '[]'::JSONB,
        featured BOOLEAN NOT NULL DEFAULT FALSE,
        status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
        search_text TEXT NOT NULL DEFAULT '',
        created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS products_category_idx ON products (category_id);
      CREATE INDEX IF NOT EXISTS products_seller_idx ON products (seller_id);
      CREATE INDEX IF NOT EXISTS products_status_idx ON products (status);
      CREATE INDEX IF NOT EXISTS products_price_idx ON products (price);
      CREATE INDEX IF NOT EXISTS products_created_at_idx ON products (created_at DESC);

      CREATE TABLE IF NOT EXISTS audit_logs (
        id TEXT PRIMARY KEY,
        actor_id TEXT REFERENCES users(id) ON DELETE SET NULL,
        action TEXT NOT NULL,
        entity_type TEXT NOT NULL,
        entity_id TEXT,
        metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
        ip TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS audit_logs_created_at_idx ON audit_logs (created_at DESC);
      CREATE INDEX IF NOT EXISTS audit_logs_actor_idx ON audit_logs (actor_id);
      CREATE INDEX IF NOT EXISTS audit_logs_action_idx ON audit_logs (action);
    `,
  },
  {
    id: "0002_orders_foundation",
    sql: /* sql */ `
      CREATE TABLE IF NOT EXISTS orders (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
        status TEXT NOT NULL DEFAULT 'pending_payment'
          CHECK (status IN ('pending_payment', 'paid', 'cancelled', 'failed', 'refunded')),
        currency TEXT NOT NULL DEFAULT 'IRT',
        subtotal BIGINT NOT NULL CHECK (subtotal >= 0),
        discount_total BIGINT NOT NULL DEFAULT 0 CHECK (discount_total >= 0),
        total BIGINT NOT NULL CHECK (total >= 0),
        notes TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS orders_user_id_idx ON orders (user_id);
      CREATE INDEX IF NOT EXISTS orders_status_idx ON orders (status);
      CREATE INDEX IF NOT EXISTS orders_created_at_idx ON orders (created_at DESC);

      CREATE TABLE IF NOT EXISTS order_items (
        id TEXT PRIMARY KEY,
        order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
        product_id TEXT REFERENCES products(id) ON DELETE SET NULL,
        product_name_fa TEXT NOT NULL,
        product_name_en TEXT NOT NULL,
        unit_price BIGINT NOT NULL CHECK (unit_price >= 0),
        quantity INTEGER NOT NULL CHECK (quantity > 0),
        line_total BIGINT NOT NULL CHECK (line_total >= 0),
        delivery TEXT[] NOT NULL DEFAULT ARRAY['file']::TEXT[],
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS order_items_order_id_idx ON order_items (order_id);
      CREATE INDEX IF NOT EXISTS order_items_product_id_idx ON order_items (product_id);
    `,
  },
  {
    id: "0003_orders_tracking",
    sql: /* sql */ `
      CREATE SEQUENCE IF NOT EXISTS order_number_seq START WITH 1001;

      ALTER TABLE orders ADD COLUMN IF NOT EXISTS order_number TEXT;
      ALTER TABLE orders ADD COLUMN IF NOT EXISTS idempotency_key TEXT;

      -- سفارش‌های قدیمی (قبل از شماره‌گذاری) شماره ترتیبی می‌گیرند.
      UPDATE orders
         SET order_number = 'KD-' || LPAD(nextval('order_number_seq')::TEXT, 6, '0')
       WHERE order_number IS NULL;

      ALTER TABLE orders ALTER COLUMN order_number SET NOT NULL;

      CREATE UNIQUE INDEX IF NOT EXISTS orders_order_number_uq ON orders (order_number);
      CREATE UNIQUE INDEX IF NOT EXISTS orders_user_idempotency_uq
        ON orders (user_id, idempotency_key)
        WHERE idempotency_key IS NOT NULL;
    `,
  },
  {
    id: "0004_payments_foundation",
    sql: /* sql */ `
      CREATE TABLE IF NOT EXISTS payment_intents (
        id TEXT PRIMARY KEY,
        order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
        provider TEXT NOT NULL,
        provider_reference TEXT,
        status TEXT NOT NULL DEFAULT 'pending'
          CHECK (status IN ('pending', 'paid', 'failed', 'cancelled')),
        amount BIGINT NOT NULL CHECK (amount >= 0),
        currency TEXT NOT NULL DEFAULT 'IRT',
        redirect_url TEXT,
        failure_reason TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        paid_at TIMESTAMPTZ
      );
      CREATE INDEX IF NOT EXISTS payment_intents_order_id_idx ON payment_intents (order_id);
      CREATE INDEX IF NOT EXISTS payment_intents_status_idx ON payment_intents (status);
      CREATE UNIQUE INDEX IF NOT EXISTS payment_intents_provider_reference_uq
        ON payment_intents (provider, provider_reference)
        WHERE provider_reference IS NOT NULL;
      -- در هر لحظه فقط یک تراکنش در انتظار برای هر سفارش مجاز است؛ پس از failed/cancelled تلاش تازه ممکن است.
      CREATE UNIQUE INDEX IF NOT EXISTS payment_intents_active_order_uq
        ON payment_intents (order_id)
        WHERE status = 'pending';

      CREATE TABLE IF NOT EXISTS payment_events (
        id TEXT PRIMARY KEY,
        provider TEXT NOT NULL,
        event_id TEXT NOT NULL,
        intent_id TEXT REFERENCES payment_intents(id) ON DELETE SET NULL,
        order_id TEXT REFERENCES orders(id) ON DELETE SET NULL,
        type TEXT NOT NULL,
        metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
        processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        UNIQUE (provider, event_id)
      );
      CREATE INDEX IF NOT EXISTS payment_events_intent_idx ON payment_events (intent_id);
      CREATE INDEX IF NOT EXISTS payment_events_order_idx ON payment_events (order_id);
    `,
  },
  {
    id: "0005_deliverables_foundation",
    sql: /* sql */ `
      CREATE TABLE IF NOT EXISTS deliverables (
        id TEXT PRIMARY KEY,
        order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
        product_id TEXT REFERENCES products(id) ON DELETE SET NULL,
        type TEXT NOT NULL CHECK (type IN ('file', 'license', 'service')),
        status TEXT NOT NULL DEFAULT 'pending'
          CHECK (status IN ('pending', 'available', 'delivered', 'revoked')),
        title TEXT NOT NULL,
        file_path TEXT,
        license_key TEXT,
        service_note TEXT,
        expires_at TIMESTAMPTZ,
        delivered_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS deliverables_order_id_idx ON deliverables (order_id);
      CREATE INDEX IF NOT EXISTS deliverables_status_idx ON deliverables (status);
      CREATE UNIQUE INDEX IF NOT EXISTS deliverables_order_product_type_uq
        ON deliverables (order_id, product_id, type);
    `,
  },
  {
    id: "0006_seller_applications",
    sql: /* sql */ `
      CREATE TABLE IF NOT EXISTS seller_applications (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        store_name TEXT NOT NULL,
        description TEXT NOT NULL,
        website TEXT,
        phone TEXT,
        status TEXT NOT NULL DEFAULT 'pending'
          CHECK (status IN ('pending', 'approved', 'rejected')),
        review_note TEXT,
        reviewed_by TEXT REFERENCES users(id) ON DELETE SET NULL,
        reviewed_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS seller_applications_user_id_idx ON seller_applications (user_id);
      CREATE INDEX IF NOT EXISTS seller_applications_status_idx ON seller_applications (status);
      CREATE INDEX IF NOT EXISTS seller_applications_created_at_idx ON seller_applications (created_at DESC);
      -- هر کاربر در هر لحظه فقط یک درخواست در انتظار بررسی می‌تواند داشته باشد.
      CREATE UNIQUE INDEX IF NOT EXISTS seller_applications_pending_user_uq
        ON seller_applications (user_id)
        WHERE status = 'pending';
    `,
  },
];
