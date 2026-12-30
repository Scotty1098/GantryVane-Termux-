import { qrMatrix } from '../lib/qr'

export function QrCode({ value, label }: { value: string; label: string }) {
  let matrix: boolean[][]
  try {
    matrix = qrMatrix(value)
  } catch {
    return <p className="muted">The local QR encoder could not draw this link.</p>
  }
  const quiet = 4
  const size = matrix.length + quiet * 2
  return (
    <svg className="qr-svg" viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} shapeRendering="crispEdges">
      <rect width={size} height={size} fill="#ffffff" />
      {matrix.flatMap((row, r) =>
        row.map((dark, c) => (dark ? <rect key={`${r}-${c}`} x={c + quiet} y={r + quiet} width={1} height={1} fill="#111111" /> : null)),
      )}
    </svg>
  )
}
