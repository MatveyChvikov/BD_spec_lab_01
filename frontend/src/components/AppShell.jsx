export default function AppShell({ activeTab, onTabChange, usersCount, ordersCount, statusSummary, children, banner }) {
  return (
    <div className="app">
      <header className="app-header">
        <div className="app-header__brand">
          <span className="app-header__logo" aria-hidden="true">
            ◈
          </span>
          <div>
            <h1 className="app-header__title">Marketplace</h1>
            <p className="app-header__subtitle">Учебный маркетплейс: пользователи, заказы, статусы и инварианты</p>
          </div>
        </div>
        {statusSummary ? <div className="app-header__stats">{statusSummary}</div> : null}
      </header>

      {banner}

      <nav className="app-tabs" role="tablist" aria-label="Разделы приложения">
        <button
          type="button"
          role="tab"
          id="tab-users"
          aria-selected={activeTab === 'users'}
          aria-controls="panel-users"
          className={`app-tabs__btn ${activeTab === 'users' ? 'app-tabs__btn--active' : ''}`}
          onClick={() => onTabChange('users')}
        >
          Пользователи
          <span className="app-tabs__count">{usersCount}</span>
        </button>
        <button
          type="button"
          role="tab"
          id="tab-orders"
          aria-selected={activeTab === 'orders'}
          aria-controls="panel-orders"
          className={`app-tabs__btn ${activeTab === 'orders' ? 'app-tabs__btn--active' : ''}`}
          onClick={() => onTabChange('orders')}
        >
          Заказы
          <span className="app-tabs__count">{ordersCount}</span>
        </button>
      </nav>

      <main className="app-main">{children}</main>
    </div>
  )
}
