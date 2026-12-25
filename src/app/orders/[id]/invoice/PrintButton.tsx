'use client';

export default function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="bg-brand-accent hover:bg-brand-accent-hover text-white text-xs font-bold tracking-widest uppercase px-6 py-3 rounded-full cursor-pointer"
    >
      Print or save as PDF
    </button>
  );
}
