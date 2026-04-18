-- ============================================
-- Схема базы данных маркетплейса
-- ============================================
-- Обоснование TEXT (README: не использовать TEXT без обоснования):
--   order_statuses.status, orders.status, order_status_history.status — коды
--   из ограниченного справочника, FK на order_statuses;
--   users.email — строка переменной длины с CHECK на формат и UNIQUE;
--   order_items.product_name — произвольное имя товара.

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Справочник статусов заказа
CREATE TABLE order_statuses (
    status TEXT PRIMARY KEY,
    description TEXT NOT NULL
);

INSERT INTO order_statuses (status, description) VALUES
    ('created', 'Заказ создан'),
    ('paid', 'Заказ оплачен'),
    ('cancelled', 'Заказ отменён'),
    ('shipped', 'Заказ отправлен'),
    ('completed', 'Заказ завершён');

-- Пользователи
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email TEXT NOT NULL,
    name TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT users_email_nonempty CHECK (char_length(trim(email)) > 0),
    -- POSIX: дефис в классе только в конце/начале, иначе «invalid character range»
    CONSTRAINT users_email_format CHECK (
        email ~ '^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9._-]+$'
    ),
    CONSTRAINT users_email_unique UNIQUE (email)
);

-- Заказы
CREATE TABLE orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    status TEXT NOT NULL REFERENCES order_statuses (status),
    total_amount NUMERIC(18, 2) NOT NULL DEFAULT 0
        CONSTRAINT orders_total_nonnegative CHECK (total_amount >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Позиции заказа
CREATE TABLE order_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
    product_name TEXT NOT NULL,
    price NUMERIC(18, 2) NOT NULL CONSTRAINT order_items_price_nonneg CHECK (price >= 0),
    quantity INTEGER NOT NULL CONSTRAINT order_items_qty_positive CHECK (quantity > 0),
    subtotal NUMERIC(18, 2) NOT NULL CONSTRAINT order_items_subtotal_nonneg CHECK (subtotal >= 0),
    CONSTRAINT order_items_product_nonempty CHECK (char_length(trim(product_name)) > 0)
);

-- История статусов
CREATE TABLE order_status_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
    status TEXT NOT NULL REFERENCES order_statuses (status),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================
-- КРИТИЧЕСКИЙ ИНВАРИАНТ: нельзя оплатить заказ дважды
-- ============================================
-- При попытке выставить статус заказа 'paid', если в истории уже есть 'paid' — отклоняем.

CREATE OR REPLACE FUNCTION check_order_not_already_paid()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF NEW.status = 'paid' THEN
        IF EXISTS (
            SELECT 1
            FROM order_status_history h
            WHERE h.order_id = NEW.id
              AND h.status = 'paid'
        ) THEN
            RAISE EXCEPTION 'Order % is already paid (paid status exists in history)', NEW.id
                USING ERRCODE = '23514';
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_check_order_not_already_paid
    BEFORE INSERT OR UPDATE OF status ON orders
    FOR EACH ROW
    EXECUTE PROCEDURE check_order_not_already_paid();

-- ============================================
-- Бонус (README): автоматический пересчёт total_amount по позициям
-- ============================================

CREATE OR REPLACE FUNCTION refresh_order_total_amount()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    target UUID;
BEGIN
    IF TG_OP = 'DELETE' THEN
        target := OLD.order_id;
    ELSE
        target := NEW.order_id;
    END IF;

    UPDATE orders o
    SET total_amount = COALESCE(
        (
            SELECT SUM(i.subtotal)::NUMERIC(18, 2)
            FROM order_items i
            WHERE i.order_id = target
        ),
        0::NUMERIC(18, 2)
    )
    WHERE o.id = target;

    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_order_items_refresh_total
    AFTER INSERT OR UPDATE OR DELETE ON order_items
    FOR EACH ROW
    EXECUTE PROCEDURE refresh_order_total_amount();

COMMENT ON COLUMN users.email IS
    'TEXT: email переменной длины; целостность — UNIQUE + CHECK (regex).';
COMMENT ON COLUMN order_statuses.status IS
    'TEXT: код статуса; PK и цель FK из orders / order_status_history.';
COMMENT ON COLUMN orders.status IS
    'TEXT: текущий статус; FK на order_statuses(status).';
COMMENT ON COLUMN order_items.product_name IS
    'TEXT: наименование товара; CHECK на непустое значение.';
COMMENT ON COLUMN order_status_history.status IS
    'TEXT: статус в момент записи; FK на order_statuses(status).';

-- Бонус README п.2 («автозапись истории при смене статуса»): каждый переход
-- фиксируется в домене (Order.pay/cancel/ship/complete → _append_history) и
-- сохраняется в БД через OrderRepository. Отдельный триггер ON orders.status
-- не добавлялся, чтобы не дублировать строки при том же INSERT из приложения.
