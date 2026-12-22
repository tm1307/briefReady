import { ITEM_STATUS, type ItemStatus } from '@/lib/analysis/constants';

interface StatusGlyphProps {
  status: ItemStatus;
  showLabel?: boolean;
}

const STATUS_META: Readonly<
  Record<ItemStatus, { label: string; textClass: string; bgClass: string }>
> = {
  [ITEM_STATUS.CONFIRMED]: {
    label: 'Confirmed',
    textClass: 'text-confirmed-ink',
    bgClass: 'bg-confirmed-tint',
  },
  [ITEM_STATUS.UNCLEAR]: {
    label: 'Unclear',
    textClass: 'text-unclear-ink',
    bgClass: 'bg-unclear-tint',
  },
  [ITEM_STATUS.MISSING]: {
    label: 'Missing',
    textClass: 'text-missing-ink',
    bgClass: 'bg-missing-tint',
  },
};

export function StatusGlyph({ status, showLabel = true }: StatusGlyphProps) {
  const meta = STATUS_META[status];

  const icon = (
    <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true" className="shrink-0">
      {status === ITEM_STATUS.CONFIRMED ? (
        <rect x="0.5" y="0.5" width="9" height="9" fill="currentColor" stroke="currentColor" />
      ) : status === ITEM_STATUS.UNCLEAR ? (
        <>
          <rect
            x="0.75"
            y="0.75"
            width="8.5"
            height="8.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.2"
          />
          <polygon points="1,1 9,1 1,9" fill="currentColor" />
        </>
      ) : (
        <rect
          x="0.75"
          y="0.75"
          width="8.5"
          height="8.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeDasharray="2 1.5"
        />
      )}
    </svg>
  );

  if (!showLabel) {
    return <span className={`inline-flex items-center ${meta.textClass}`}>{icon}</span>;
  }

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-sm px-1.5 py-0.5 text-[13px] font-medium ${meta.bgClass} ${meta.textClass}`}
    >
      {icon}
      <span>{meta.label}</span>
    </span>
  );
}
