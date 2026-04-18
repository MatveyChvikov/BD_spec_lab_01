import { statusLabelRu } from '../utils/orderActions'

export default function StatusBadge({ status }) {
  const s = status || ''
  return (
    <span className={`status-badge status-${s}`} title={statusLabelRu(s)}>
      {statusLabelRu(s)}
    </span>
  )
}
