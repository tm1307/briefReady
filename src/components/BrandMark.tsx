export function BrandMark() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 18 18"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect x="1" y="2" width="7" height="7" fill="var(--confirmed-ink)" />
      <rect x="10" y="2" width="7" height="7" stroke="var(--unclear-ink)" strokeWidth="1.4" />
      <polygon points="10,2 17,2 10,9" fill="var(--unclear-ink)" />
      <rect
        x="1"
        y="11"
        width="16"
        height="5"
        stroke="var(--missing-ink)"
        strokeWidth="1.3"
        strokeDasharray="2.5 2"
      />
    </svg>
  );
}
