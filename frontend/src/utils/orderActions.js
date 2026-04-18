/**
 * Which primary actions are allowed for a given order status (matches backend domain).
 * @param {string} status
 */
export function getOrderActionHints(status) {
  switch (status) {
    case 'created':
      return {
        canAddItems: true,
        canPay: true,
        canCancel: true,
        canShip: false,
        canComplete: false,
        hint: 'Можно добавлять позиции, оплатить или отменить заказ.',
      }
    case 'paid':
      return {
        canAddItems: false,
        canPay: false,
        canCancel: false,
        canShip: true,
        canComplete: false,
        hint: 'Оплачен. Следующий шаг — отправка (Ship).',
      }
    case 'shipped':
      return {
        canAddItems: false,
        canPay: false,
        canCancel: false,
        canShip: false,
        canComplete: true,
        hint: 'Отправлен. Можно завершить заказ (Complete).',
      }
    case 'completed':
      return {
        canAddItems: false,
        canPay: false,
        canCancel: false,
        canShip: false,
        canComplete: false,
        hint: 'Заказ завершён — действий нет.',
      }
    case 'cancelled':
      return {
        canAddItems: false,
        canPay: false,
        canCancel: false,
        canShip: false,
        canComplete: false,
        hint: 'Заказ отменён — действий нет.',
      }
    default:
      return {
        canAddItems: false,
        canPay: false,
        canCancel: false,
        canShip: false,
        canComplete: false,
        hint: '',
      }
  }
}

/** @param {string} status */
export function statusLabelRu(status) {
  const map = {
    created: 'Создан',
    paid: 'Оплачен',
    cancelled: 'Отменён',
    shipped: 'Отправлен',
    completed: 'Завершён',
  }
  return map[status] || status
}
