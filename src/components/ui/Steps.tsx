/** Short steps with their numbers. */
export default function Steps({ steps, className = '' }: { steps: readonly string[]; className?: string }) {
  return (
    <ol className={`space-y-2 ${className}`}>
      {steps.map((step, i) => (
        <li key={step} className="flex items-center gap-3 text-[1.0625rem] font-medium leading-snug">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-turmeric font-display text-lg font-bold leading-none text-ink">
            {i + 1}
          </span>
          {step}
        </li>
      ))}
    </ol>
  );
}
