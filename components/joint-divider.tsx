/** A row of dovetails where one coloured band meets the next. Set the colour of the lower band with text-*. */
export function JointDivider({ className = "text-walnut" }: { className?: string }) {
  return <div aria-hidden="true" className={`joint-divider ${className}`} />;
}
