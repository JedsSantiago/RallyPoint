/** The pickleball: a yellow ball with a few holes. */
export function Ball({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} aria-hidden="true">
      <circle cx="10" cy="10" r="10" className="fill-ball" />
      <g className="fill-ink" opacity="0.2">
        <circle cx="7" cy="7.5" r="1.3" /><circle cx="12.6" cy="6.4" r="1.3" /><circle cx="9.6" cy="12.6" r="1.3" />
      </g>
    </svg>
  );
}

/** "Rally Courts" wordmark with the yellow ball in front (hide the ball per breakpoint with ballClassName). */
export default function Logo({
  className = "text-[22px] lg:text-[26px]",
  ballClassName = "size-[15px] lg:size-5",
}: {
  className?: string;
  ballClassName?: string;
}) {
  return (
    <span className={`flex items-center gap-2.5 font-serif italic tracking-[-0.01em] ${className}`}>
      <Ball className={ballClassName} />
      Rally Courts
    </span>
  );
}
