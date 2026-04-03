export default function LoaderOverlay({ visible, text }) {
  if (!visible) return null
  return (
    <div className="loader-overlay">
      <div className="loader-spinner" />
      <div className="loader-text">{text || 'Loading…'}</div>
    </div>
  )
}
