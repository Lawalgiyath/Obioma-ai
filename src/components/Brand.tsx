/** A bodice block outline with a fold line: the shape the product draws. */
export default function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M4 3.5h3.2c.4 1.6 1.4 2.5 2.8 2.5S12.4 5.1 12.8 3.5H14l5.5 2.2-.9 4.3-2.6-.6V20.5H4"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path d="M4 3.5v17" stroke="currentColor" strokeWidth="1.6" strokeDasharray="2 2" strokeLinecap="round" />
    </svg>
  );
}

export function Brand() {
  return (
    <span className="brand">
      <BrandMark className="brand-mark" />
      Obioma
    </span>
  );
}
