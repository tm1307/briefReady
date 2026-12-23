export function BrandMark({ inverted = false }: { inverted?: boolean }) {
  const confirmed = inverted ? '#86efac' : 'var(--confirmed-ink)';
  const unclear = inverted ? '#fde047' : 'var(--unclear-ink)';
  const missing = inverted ? '#fca5a5' : 'var(--missing-ink)';

  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 18 18"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect x="1" y="2" width="7" height="7" fill={confirmed} />
      <rect x="10" y="2" width="7" height="7" stroke={unclear} strokeWidth="1.4" />
      <polygon points="10,2 17,2 10,9" fill={unclear} />
      <rect
        x="1"
        y="11"
        width="16"
        height="5"
        stroke={missing}
        strokeWidth="1.3"
        strokeDasharray="2.5 2"
      />
    </svg>
  );
}
