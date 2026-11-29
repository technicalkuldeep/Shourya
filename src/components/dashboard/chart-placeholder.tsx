export function ChartPlaceholder() {
  return <div className="chart-placeholder" role="status" aria-label="Loading preparation chart">
    <svg viewBox="0 0 320 95" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 25H320M0 50H320M0 75H320" />
      <path d="M0 70C35 71 48 43 77 44S118 62 147 48 183 20 207 34 239 53 264 34 302 19 320 14" />
    </svg>
  </div>
}
