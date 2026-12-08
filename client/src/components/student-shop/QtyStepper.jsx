import { Minus, Plus } from 'lucide-react';

export default function QtyStepper({ value, max, onChange, compact = false }) {
  const button = `grid place-items-center rounded-lg text-slate-600 transition hover:bg-slate-100 disabled:opacity-40 disabled:hover:bg-transparent ${
    compact ? 'size-8' : 'size-10'
  }`;

  return (
    <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white p-0.5">
      <button type="button" aria-label="Decrease quantity" className={button} onClick={() => onChange(value - 1)}>
        <Minus className="size-4" />
      </button>
      <span className="min-w-8 text-center text-sm font-semibold tabular-nums" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        aria-label="Increase quantity"
        className={button}
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
      >
        <Plus className="size-4" />
      </button>
    </div>
  );
}