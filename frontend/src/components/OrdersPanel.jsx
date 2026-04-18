import { useMemo, useState, useEffect } from 'react'
import OrderCard from './OrderCard'
import Button from './Button'
import EmptyState from './EmptyState'
import { apiUrl, readJsonSafe } from '../utils/api'
import { formatMoney, shortOrderId } from '../utils/format'

const STATUS_FILTERS = [
  { value: 'all', label: 'Все' },
  { value: 'created', label: 'Создан' },
  { value: 'paid', label: 'Оплачен' },
  { value: 'shipped', label: 'Отправлен' },
  { value: 'completed', label: 'Завершён' },
  { value: 'cancelled', label: 'Отменён' },
]

export default function OrdersPanel({
  users,
  orders,
  ordersLoading,
  ordersTick,
  mutationKey,
  onNotify,
  onCreateOrder,
  onAddItem,
  onPay,
  onCancel,
  onShip,
  onComplete,
}) {
  const [selectedUserId, setSelectedUserId] = useState('')
  const [selectedOrderId, setSelectedOrderId] = useState('')
  const [productName, setProductName] = useState('')
  const [productPrice, setProductPrice] = useState('')
  const [productQty, setProductQty] = useState('1')
  const [itemFieldErrors, setItemFieldErrors] = useState({})

  const [statusFilter, setStatusFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [sortDesc, setSortDesc] = useState(true)
  const [expandedId, setExpandedId] = useState(null)
  const [detail, setDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)

  const userById = useMemo(() => {
    const m = new Map()
    users.forEach((u) => m.set(u.id, u))
    return m
  }, [users])

  const editableOrders = useMemo(() => orders.filter((o) => o.status === 'created'), [orders])

  /** Заказы в статусе «Создан» только у пользователя, выбранного в форме «Новый заказ» */
  const editableOrdersForSelectedUser = useMemo(() => {
    if (!selectedUserId) return []
    return editableOrders.filter((o) => o.user_id === selectedUserId)
  }, [editableOrders, selectedUserId])

  useEffect(() => {
    setSelectedOrderId((prev) => {
      if (!prev) return ''
      const stillValid = editableOrdersForSelectedUser.some((o) => o.id === prev)
      return stillValid ? prev : ''
    })
  }, [editableOrdersForSelectedUser])

  const filteredSorted = useMemo(() => {
    let list = [...orders]
    const q = search.trim().toLowerCase()
    if (q) {
      list = list.filter((o) => {
        const mail = userById.get(o.user_id)?.email?.toLowerCase() || ''
        return o.id.toLowerCase().includes(q) || mail.includes(q)
      })
    }
    if (statusFilter !== 'all') list = list.filter((o) => o.status === statusFilter)
    list.sort((a, b) => {
      const ta = new Date(a.created_at).getTime()
      const tb = new Date(b.created_at).getTime()
      return sortDesc ? tb - ta : ta - tb
    })
    return list
  }, [orders, search, statusFilter, sortDesc, userById])

  useEffect(() => {
    if (!expandedId) {
      setDetail(null)
      return
    }
    setDetail(null)
    let cancelled = false
    setDetailLoading(true)
    fetch(apiUrl(`/orders/${expandedId}`))
      .then(async (res) => {
        const data = await readJsonSafe(res)
        if (!cancelled && res.ok) setDetail(data)
        else if (!cancelled) setDetail(null)
      })
      .catch(() => {
        if (!cancelled) setDetail(null)
      })
      .finally(() => {
        if (!cancelled) setDetailLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [expandedId, ordersTick])

  const toggleExpand = (id) => {
    setExpandedId((cur) => (cur === id ? null : id))
  }

  const validateItem = () => {
    const err = {}
    if (!productName.trim()) err.productName = 'Укажите название товара'
    const price = Number(productPrice)
    if (productPrice === '' || Number.isNaN(price) || price < 0) err.price = 'Цена должна быть числом ≥ 0'
    const qty = parseInt(productQty, 10)
    if (productQty === '' || Number.isNaN(qty) || qty < 1) err.quantity = 'Количество — целое число ≥ 1'
    setItemFieldErrors(err)
    return Object.keys(err).length === 0
  }

  const handleCreateOrder = async (e) => {
    e.preventDefault()
    if (!selectedUserId) {
      onNotify('error', 'Выберите пользователя')
      return
    }
    await onCreateOrder(selectedUserId)
  }

  const handleAddItem = async (e) => {
    e.preventDefault()
    if (!selectedUserId) {
      onNotify('error', 'Сначала выберите пользователя в форме «Новый заказ»')
      return
    }
    if (!selectedOrderId) {
      onNotify('error', 'Выберите заказ из списка этого пользователя')
      return
    }
    if (!validateItem()) return
    const ok = await onAddItem({
      orderId: selectedOrderId,
      product_name: productName.trim(),
      price: Number(productPrice),
      quantity: parseInt(productQty, 10),
    })
    if (ok) {
      setProductName('')
      setProductPrice('')
      setProductQty('1')
      setItemFieldErrors({})
    }
  }

  return (
    <div id="panel-orders" role="tabpanel" aria-labelledby="tab-orders" className="orders-layout">
      <div className="orders-toolbar card card--flat">
        <div className="orders-toolbar__row">
          <div className="field field--inline">
            <label className="field__label" htmlFor="order-search">
              Поиск
            </label>
            <input
              id="order-search"
              type="search"
              className="field__input"
              placeholder="ID заказа или email покупателя"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="field field--inline">
            <span className="field__label" id="sort-label">
              Сортировка
            </span>
            <button
              type="button"
              className="btn btn--secondary btn--small"
              onClick={() => setSortDesc((s) => !s)}
              aria-labelledby="sort-label"
            >
              {sortDesc ? 'Сначала новые' : 'Сначала старые'}
            </button>
          </div>
        </div>
        <div className="chip-row" role="group" aria-label="Фильтр по статусу">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              className={`chip ${statusFilter === f.value ? 'chip--active' : ''}`}
              onClick={() => setStatusFilter(f.value)}
              aria-pressed={statusFilter === f.value}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="panel-grid panel-grid--orders">
        <section className="card card--form" aria-labelledby="create-order-title">
          <h2 id="create-order-title" className="card__title">
            Новый заказ
          </h2>
          <p className="card__lead">Заказ создаётся в статусе «Создан», затем в него можно добавить позиции.</p>
          <form onSubmit={handleCreateOrder}>
            <div className="field">
              <label className="field__label" htmlFor="order-user">
                Пользователь
              </label>
              <select
                id="order-user"
                className="field__input field__select"
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
                required
              >
                <option value="">Выберите пользователя…</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.email}
                  </option>
                ))}
              </select>
            </div>
            {users.length === 0 ? (
              <p className="muted">Сначала создайте пользователя во вкладке «Пользователи».</p>
            ) : (
              <Button type="submit" variant="primary" loading={mutationKey === 'create-order'} disabled={!!mutationKey && mutationKey !== 'create-order'}>
                Создать заказ
              </Button>
            )}
          </form>
        </section>

        <section className="card card--form" aria-labelledby="add-item-title">
          <h2 id="add-item-title" className="card__title">
            Добавить позицию
          </h2>
          <p className="card__lead">
            Список заказов привязан к пользователю, выбранному в форме «Новый заказ» слева. Показываются только заказы в
            статусе «Создан» — в оплаченный или отменённый заказ позиции добавить нельзя.
          </p>
          <form onSubmit={handleAddItem} noValidate>
            <div className="field">
              <label className="field__label" htmlFor="item-order">
                Заказ выбранного пользователя
              </label>
              <select
                id="item-order"
                className="field__input field__select"
                value={selectedOrderId}
                onChange={(e) => setSelectedOrderId(e.target.value)}
                disabled={!selectedUserId}
                aria-describedby="item-order-hint"
              >
                <option value="">
                  {!selectedUserId ? 'Сначала выберите пользователя слева…' : 'Выберите заказ…'}
                </option>
                {editableOrdersForSelectedUser.map((o) => {
                  const mail = userById.get(o.user_id)?.email || o.user_id
                  return (
                    <option key={o.id} value={o.id}>
                      #{shortOrderId(o.id)} · {mail} · {formatMoney(o.total_amount)}
                    </option>
                  )
                })}
              </select>
              {!selectedUserId ? (
                <p className="field__hint" id="item-order-hint">
                  Выберите того же пользователя в блоке «Новый заказ», чтобы увидеть его черновые заказы и добавить в них
                  позиции.
                </p>
              ) : editableOrdersForSelectedUser.length === 0 ? (
                <p className="field__hint" id="item-order-hint">
                  {editableOrders.length === 0
                    ? 'Нет ни одного заказа в статусе «Создан». Нажмите «Создать заказ» слева.'
                    : 'У этого пользователя нет заказов в статусе «Создан». Создайте заказ слева или выберите другого пользователя.'}
                </p>
              ) : (
                <p className="field__hint" id="item-order-hint">
                  Цена ≥ 0, количество ≥ 1. Сумма позиции пересчитывается на сервере.
                </p>
              )}
            </div>
            <div className="field-row">
              <div className="field">
                <label className="field__label" htmlFor="item-name">
                  Товар
                </label>
                <input
                  id="item-name"
                  className={`field__input ${itemFieldErrors.productName ? 'field__input--invalid' : ''}`}
                  value={productName}
                  onChange={(e) => {
                    setProductName(e.target.value)
                    setItemFieldErrors((er) => ({ ...er, productName: '' }))
                  }}
                  placeholder="Например, iPhone 15"
                  aria-invalid={!!itemFieldErrors.productName}
                  aria-describedby={itemFieldErrors.productName ? 'item-name-err' : 'item-order-hint'}
                />
                {itemFieldErrors.productName ? (
                  <p id="item-name-err" className="field__error" role="alert">
                    {itemFieldErrors.productName}
                  </p>
                ) : null}
              </div>
              <div className="field">
                <label className="field__label" htmlFor="item-price">
                  Цена
                </label>
                <input
                  id="item-price"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.01"
                  className={`field__input ${itemFieldErrors.price ? 'field__input--invalid' : ''}`}
                  value={productPrice}
                  onChange={(e) => {
                    setProductPrice(e.target.value)
                    setItemFieldErrors((er) => ({ ...er, price: '' }))
                  }}
                  placeholder="0"
                  aria-invalid={!!itemFieldErrors.price}
                />
                {itemFieldErrors.price ? (
                  <p className="field__error" role="alert">
                    {itemFieldErrors.price}
                  </p>
                ) : null}
              </div>
              <div className="field">
                <label className="field__label" htmlFor="item-qty">
                  Кол-во
                </label>
                <input
                  id="item-qty"
                  type="number"
                  inputMode="numeric"
                  min="1"
                  step="1"
                  className={`field__input ${itemFieldErrors.quantity ? 'field__input--invalid' : ''}`}
                  value={productQty}
                  onChange={(e) => {
                    setProductQty(e.target.value)
                    setItemFieldErrors((er) => ({ ...er, quantity: '' }))
                  }}
                  aria-invalid={!!itemFieldErrors.quantity}
                />
                {itemFieldErrors.quantity ? (
                  <p className="field__error" role="alert">
                    {itemFieldErrors.quantity}
                  </p>
                ) : null}
              </div>
            </div>
            <Button
              type="submit"
              variant="primary"
              loading={mutationKey === 'add-item'}
              disabled={!selectedUserId || !selectedOrderId || (!!mutationKey && mutationKey !== 'add-item')}
            >
              Добавить в заказ
            </Button>
          </form>
        </section>
      </div>

      <section className="card" aria-labelledby="orders-list-title">
        <h2 id="orders-list-title" className="card__title">
          Заказы
          {!ordersLoading ? <span className="card__badge">{filteredSorted.length}</span> : null}
        </h2>
        {ordersLoading && orders.length === 0 ? (
          <p className="muted" aria-live="polite">
            Загрузка…
          </p>
        ) : filteredSorted.length === 0 ? (
          <EmptyState
            title={orders.length === 0 ? 'Заказов пока нет' : 'Ничего не найдено'}
            description={
              orders.length === 0
                ? 'Создайте заказ и при необходимости добавьте позиции.'
                : 'Измените фильтр статуса или строку поиска.'
            }
            icon="🧾"
          />
        ) : (
          <div className="order-list">
            {filteredSorted.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                userEmail={userById.get(order.user_id)?.email}
                expanded={expandedId === order.id}
                onToggleExpand={toggleExpand}
                detail={expandedId === order.id ? detail : null}
                detailLoading={expandedId === order.id && detailLoading}
                mutationKey={mutationKey}
                onPay={onPay}
                onCancel={onCancel}
                onShip={onShip}
                onComplete={onComplete}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
