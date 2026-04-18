import { useState } from 'react'
import Button from './Button'
import EmptyState from './EmptyState'
import { formatDateTime } from '../utils/format'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function UsersPanel({ users, loadingList, submitting, onCreateUser }) {
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [emailError, setEmailError] = useState('')

  const validateEmail = (value) => {
    const v = value.trim()
    if (!v) {
      setEmailError('Введите email')
      return false
    }
    if (!EMAIL_RE.test(v)) {
      setEmailError('Похоже на неверный формат email')
      return false
    }
    setEmailError('')
    return true
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validateEmail(email)) return
    const ok = await onCreateUser(email.trim(), name.trim())
    if (ok) {
      setEmail('')
      setName('')
    }
  }

  return (
    <div id="panel-users" role="tabpanel" aria-labelledby="tab-users" className="panel-grid">
      <section className="card card--form" aria-labelledby="users-form-title">
        <h2 id="users-form-title" className="card__title">
          Новый пользователь
        </h2>
        <p className="card__lead">Email должен быть уникальным. Имя можно оставить пустым.</p>
        <form onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label className="field__label" htmlFor="user-email">
              Email <span aria-hidden="true">*</span>
            </label>
            <input
              id="user-email"
              name="email"
              type="email"
              autoComplete="email"
              className={`field__input ${emailError ? 'field__input--invalid' : ''}`}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                if (emailError) setEmailError('')
              }}
              onBlur={() => email && validateEmail(email)}
              placeholder="you@example.com"
              aria-invalid={!!emailError}
              aria-describedby={emailError ? 'user-email-err' : undefined}
            />
            {emailError ? (
              <p id="user-email-err" className="field__error" role="alert">
                {emailError}
              </p>
            ) : null}
          </div>
          <div className="field">
            <label className="field__label" htmlFor="user-name">
              Имя
            </label>
            <input
              id="user-name"
              name="name"
              type="text"
              className="field__input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Как к вам обращаться"
            />
          </div>
          <Button type="submit" variant="primary" loading={submitting}>
            Создать пользователя
          </Button>
        </form>
      </section>

      <section className="card" aria-labelledby="users-list-title">
        <h2 id="users-list-title" className="card__title">
          Список пользователей
        </h2>
        {loadingList && users.length === 0 ? (
          <p className="muted" aria-live="polite">
            Загрузка…
          </p>
        ) : users.length === 0 ? (
          <EmptyState
            title="Пока никого нет"
            description="Создайте первого пользователя в форме слева — он появится в этом списке."
            icon="👤"
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Email</th>
                  <th scope="col">Имя</th>
                  <th scope="col">Регистрация</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <span className="cell-ellipsis" title={u.email}>
                        {u.email}
                      </span>
                    </td>
                    <td>{u.name?.trim() ? u.name : '—'}</td>
                    <td>
                      <time dateTime={u.created_at}>{formatDateTime(u.created_at)}</time>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
