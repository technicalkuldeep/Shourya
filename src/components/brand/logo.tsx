export function Logo({ stacked = false, markOnly = false }: { stacked?: boolean; markOnly?: boolean }) {
  return <span className={stacked ? "brand stacked" : "brand"} aria-label="Shourya">
    <svg viewBox="0 0 80 65" aria-hidden="true"><path fill="currentColor" fillRule="evenodd" d="M40 4 L73 55 L40 40 L7 55 Z M40 17 L55 43 L40 35 L25 43 Z" /></svg>
    {!markOnly && <strong>shourya.</strong>}
    {stacked && <small>Built by discipline.</small>}
  </span>
}
