import { Minus, Plus } from 'lucide-react';

interface Props {
  quantity: number;
  canAdd: boolean;
  onChange: (quantity: number) => void;
}

const BUTTON =
  'flex h-11 w-11 cursor-pointer items-center justify-center transition-colors hover:bg-turmeric disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent';

export default function QuantityPicker({ quantity, canAdd, onChange }: Props) {
  return (
    <div className="inline-flex items-center overflow-hidden rounded-full border-[1.5px] border-ink/20 bg-white">
      <button
        type="button"
        onClick={() => onChange(quantity - 1)}
        disabled={quantity <= 1}
        aria-label="Decrease quantity"
        className={BUTTON}
      >
        <Minus className="h-4 w-4" />
      </button>
      <span className="min-w-7 text-center font-bold">{quantity}</span>
      <button
        type="button"
        onClick={() => onChange(quantity + 1)}
        disabled={!canAdd}
        aria-label="Increase quantity"
        className={BUTTON}
      >
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}
