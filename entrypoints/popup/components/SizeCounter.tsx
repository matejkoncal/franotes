import { QUOTA_BYTES_PER_ITEM } from '@/lib/storage';

interface SizeCounterProps {
  readonly size: number;
  readonly overLimit: boolean;
}

export function SizeCounter({
  size,
  overLimit,
}: SizeCounterProps) {
  return (
    <span
      className={overLimit ? 'size-counter size-counter-error' : 'size-counter'}
      title="Item size vs. chrome.storage.sync per-item quota"
    >
      {size}/{QUOTA_BYTES_PER_ITEM}
    </span>
  );
}
