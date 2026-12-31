// Shown on invented starter products until the client's own replace them.
export function SampleMark({ className = "ml-1 inline-block" }: { className?: string }) {
  return <span className={`cut bg-ink px-3 text-label [--cut:1rem] text-cream ${className}`}>Sample</span>;
}
