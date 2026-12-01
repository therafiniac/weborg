import "./HiddenItems.css";

export default function HiddenItems({
  count,
  message,
  className,
}: {
  count: number | null;
  message?: string;
  className: string;
}) {
  return (
    <div className="hidden-items">
      {message && <p className={className}>{message}</p>}
      {Array.from({ length: Math.min(count ?? 3, 3) }, (_, index) => (
        <span key={index} className="hidden-items__bar" aria-hidden="true" />
      ))}
    </div>
  );
}
