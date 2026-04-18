import StatusBadge from './StatusBadge'
import Button from './Button'
import { formatMoney, formatDateTime, shortOrderId } from '../utils/format'
import { getOrderActionHints, statusLabelRu } from '../utils/orderActions'

export default function OrderCard({
  order,
  userEmail,
  expanded,
  onToggleExpand,
  detail,
  detailLoading,
  mutationKey,
  onPay,
  onCancel,
  onShip,
  onComplete,
}) {
  const hints = getOrderActionHints(order.status)
  const busy = (action) => mutationKey === `${action}:${order.id}`
  const items = order.items || []
  const history = detail?.status_history || []

  return (
    <article className={`order-card ${expanded ? 'order-card--expanded' : ''}`}>
      <header className="order-card__head">
        <div className="order-card__head-main">
          <button
            type="button"
            className="order-card__expand-toggle"
            onClick={() => onToggleExpand(order.id)}
            aria-expanded={expanded}
            aria-controls={`order-body-${order.id}`}
            id={`order-head-${order.id}`}
          >
            <span className="order-card__chevron" aria-hidden="true">
              {expanded ? '▼' : '▶'}
            </span>
            <span className="order-card__title">
              Заказ <code className="order-card__id">{shortOrderId(order.id)}</code>
            </span>
          </button>
          <StatusBadge status={order.status} />
        </div>
        <div className="order-card__meta">
          <span className="order-card__amount">{formatMoney(order.total_amount)}</span>
        </div>
      </header>

      <div className="order-card__subline">
        <span className="order-card__customer" title={userEmail || order.user_id}>
          Покупатель: <strong>{userEmail || order.user_id}</strong>
        </span>
        <span className="order-card__date">Создан: {formatDateTime(order.created_at)}</span>
      </div>

      <p className="order-card__hint">{hints.hint}</p>

      <footer className="order-card__actions">
        {hints.canPay ? (
          <Button variant="success" onClick={() => onPay(order.id)} loading={busy('pay')} disabled={!!mutationKey && !busy('pay')}>
            Оплатить
          </Button>
        ) : null}
        {hints.canCancel ? (
          <Button variant="danger" onClick={() => onCancel(order.id)} loading={busy('cancel')} disabled={!!mutationKey && !busy('cancel')}>
            Отменить
          </Button>
        ) : null}
        {hints.canShip ? (
          <Button variant="primary" onClick={() => onShip(order.id)} loading={busy('ship')} disabled={!!mutationKey && !busy('ship')}>
            Отправить
          </Button>
        ) : null}
        {hints.canComplete ? (
          <Button variant="secondary" onClick={() => onComplete(order.id)} loading={busy('complete')} disabled={!!mutationKey && !busy('complete')}>
            Завершить
          </Button>
        ) : null}
      </footer>

      {expanded ? (
        <div className="order-card__body" id={`order-body-${order.id}`} role="region" aria-labelledby={`order-head-${order.id}`}>
          <section className="order-card__section">
            <h4 className="order-card__section-title">Позиции</h4>
            {items.length === 0 ? (
              <p className="order-card__muted">В заказе пока нет товаров — добавьте позиции, пока статус «Создан».</p>
            ) : (
              <ul className="order-card__items">
                {items.map((item) => (
                  <li key={item.id} className="order-card__item">
                    <span className="order-card__item-name">
                      {item.product_name}{' '}
                      <span className="order-card__item-qty">×{item.quantity}</span>
                    </span>
                    <span className="order-card__item-price">{formatMoney(item.price)} за шт.</span>
                    <span className="order-card__item-sub">{formatMoney(item.subtotal)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="order-card__section">
            <h4 className="order-card__section-title">История статусов</h4>
            {detailLoading ? (
              <p className="order-card__muted" aria-live="polite">
                Загрузка…
              </p>
            ) : history.length === 0 ? (
              <p className="order-card__muted">Нет записей (или история ещё не подгружена).</p>
            ) : (
              <ol className="order-card__timeline">
                {history.map((h) => (
                  <li key={h.id} className="order-card__timeline-item">
                    <span className="order-card__timeline-status">{statusLabelRu(h.status)}</span>
                    <time className="order-card__timeline-time" dateTime={h.changed_at}>
                      {formatDateTime(h.changed_at)}
                    </time>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      ) : null}
    </article>
  )
}
