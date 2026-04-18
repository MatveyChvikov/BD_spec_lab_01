import { useCallback, useEffect, useMemo, useState } from 'react'
import AppShell from './components/AppShell'
import UsersPanel from './components/UsersPanel'
import OrdersPanel from './components/OrdersPanel'
import ToastBanner from './components/ToastBanner'
import { apiUrl, readJsonSafe, parseApiError } from './utils/api'

function useToast() {
  const [toast, setToast] = useState({ type: null, message: '' })

  const notify = useCallback((type, message) => {
    setToast({ type, message })
  }, [])

  useEffect(() => {
    if (!toast.message) return undefined
    const ms = toast.type === 'error' ? 7000 : 4500
    const t = setTimeout(() => setToast({ type: null, message: '' }), ms)
    return () => clearTimeout(t)
  }, [toast.message, toast.type])

  const dismiss = useCallback(() => setToast({ type: null, message: '' }), [])

  return { toast, notify, dismiss }
}

export default function App() {
  const [activeTab, setActiveTab] = useState('users')
  const [users, setUsers] = useState([])
  const [orders, setOrders] = useState([])
  const [bootstrapLoading, setBootstrapLoading] = useState(true)
  const [usersSubmitting, setUsersSubmitting] = useState(false)
  const [mutationKey, setMutationKey] = useState(null)
  const [ordersTick, setOrdersTick] = useState(0)
  const { toast, notify, dismiss } = useToast()

  const bumpOrders = useCallback(() => {
    setOrdersTick((n) => n + 1)
  }, [])

  const loadUsers = useCallback(async () => {
    try {
      const res = await fetch(apiUrl('/users'))
      if (res.ok) setUsers(await res.json())
      else notify('error', parseApiError(await readJsonSafe(res)))
    } catch {
      notify('error', 'Не удалось загрузить пользователей. Проверьте, что backend запущен.')
    }
  }, [notify])

  const loadOrders = useCallback(async () => {
    try {
      const res = await fetch(apiUrl('/orders'))
      if (res.ok) {
        setOrders(await res.json())
        bumpOrders()
      } else notify('error', parseApiError(await readJsonSafe(res)))
    } catch {
      notify('error', 'Не удалось загрузить заказы.')
    }
  }, [notify, bumpOrders])

  useEffect(() => {
    let alive = true
    ;(async () => {
      setBootstrapLoading(true)
      await Promise.all([loadUsers(), loadOrders()])
      if (alive) setBootstrapLoading(false)
    })()
    return () => {
      alive = false
    }
  }, [loadUsers, loadOrders])

  const onCreateUser = useCallback(
    async (email, name) => {
      setUsersSubmitting(true)
      try {
        const res = await fetch(apiUrl('/users'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, name }),
        })
        const data = await readJsonSafe(res)
        if (res.ok) {
          notify('success', 'Пользователь создан')
          await loadUsers()
          return true
        }
        notify('error', parseApiError(data))
        return false
      } catch {
        notify('error', 'Сеть недоступна или сервер не отвечает')
        return false
      } finally {
        setUsersSubmitting(false)
      }
    },
    [loadUsers, notify],
  )

  const onCreateOrder = useCallback(
    async (userId) => {
      setMutationKey('create-order')
      try {
        const res = await fetch(apiUrl('/orders'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ user_id: userId }),
        })
        const data = await readJsonSafe(res)
        if (res.ok) {
          notify('success', 'Заказ создан')
          await loadOrders()
          return true
        }
        notify('error', parseApiError(data))
        return false
      } catch {
        notify('error', 'Не удалось создать заказ')
        return false
      } finally {
        setMutationKey(null)
      }
    },
    [loadOrders, notify],
  )

  const onAddItem = useCallback(
    async ({ orderId, product_name, price, quantity }) => {
      setMutationKey('add-item')
      try {
        const res = await fetch(apiUrl(`/orders/${orderId}/items`), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ product_name, price, quantity }),
        })
        const data = await readJsonSafe(res)
        if (res.ok) {
          notify('success', 'Позиция добавлена в заказ')
          await loadOrders()
          return true
        }
        notify('error', parseApiError(data))
        return false
      } catch {
        notify('error', 'Ошибка сети при добавлении позиции')
        return false
      } finally {
        setMutationKey(null)
      }
    },
    [loadOrders, notify],
  )

  const postOrderAction = useCallback(
    async (action, orderId) => {
      const path =
        action === 'pay'
          ? `/orders/${orderId}/pay`
          : action === 'cancel'
            ? `/orders/${orderId}/cancel`
            : action === 'ship'
              ? `/orders/${orderId}/ship`
              : `/orders/${orderId}/complete`
      setMutationKey(`${action}:${orderId}`)
      try {
        const res = await fetch(apiUrl(path), { method: 'POST' })
        const data = await readJsonSafe(res)
        if (res.ok) {
          const map = { pay: 'Заказ оплачен', cancel: 'Заказ отменён', ship: 'Отправлено', complete: 'Заказ завершён' }
          notify('success', map[action] || 'Готово')
          await loadOrders()
          return true
        }
        notify('error', parseApiError(data))
        return false
      } catch {
        notify('error', 'Сеть или сервер недоступны')
        return false
      } finally {
        setMutationKey(null)
      }
    },
    [loadOrders, notify],
  )

  const onPay = useCallback((orderId) => postOrderAction('pay', orderId), [postOrderAction])
  const onShip = useCallback((orderId) => postOrderAction('ship', orderId), [postOrderAction])
  const onComplete = useCallback((orderId) => postOrderAction('complete', orderId), [postOrderAction])

  const onCancel = useCallback(
    async (orderId) => {
      if (!window.confirm('Отменить заказ? Это действие нельзя отменить.')) return
      await postOrderAction('cancel', orderId)
    },
    [postOrderAction],
  )

  const statusSummary = useMemo(() => {
    if (orders.length === 0) return null
    const c = { created: 0, paid: 0, shipped: 0, completed: 0, cancelled: 0 }
    orders.forEach((o) => {
      if (c[o.status] != null) c[o.status] += 1
    })
    const parts = ['created', 'paid', 'shipped', 'completed', 'cancelled']
      .filter((k) => c[k] > 0)
      .map((k) => (
        <span key={k} className={`stats-pill stats-pill--${k}`}>
          {k}: {c[k]}
        </span>
      ))
    return <div className="stats-row">{parts}</div>
  }, [orders])

  const banner = (
    <ToastBanner type={toast.type} message={toast.message} onDismiss={toast.message ? dismiss : undefined} />
  )

  return (
    <AppShell
      activeTab={activeTab}
      onTabChange={setActiveTab}
      usersCount={users.length}
      ordersCount={orders.length}
      statusSummary={statusSummary}
      banner={banner}
    >
      {activeTab === 'users' ? (
        <UsersPanel users={users} loadingList={bootstrapLoading} submitting={usersSubmitting} onCreateUser={onCreateUser} />
      ) : (
        <OrdersPanel
          users={users}
          orders={orders}
          ordersLoading={bootstrapLoading}
          ordersTick={ordersTick}
          mutationKey={mutationKey}
          onNotify={notify}
          onCreateOrder={onCreateOrder}
          onAddItem={onAddItem}
          onPay={onPay}
          onCancel={onCancel}
          onShip={onShip}
          onComplete={onComplete}
        />
      )}
    </AppShell>
  )
}
