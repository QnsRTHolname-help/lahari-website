import Link from "next/link";
import type { ComponentProps } from "react";

// The shape sits on ::before so the focus outline on the element is not clipped with it.
const BASE =
  "relative isolate inline-flex min-h-14 items-center justify-center px-6 py-2 text-center text-label " +
  "transition-[scale,opacity] duration-150 ease-out active:scale-[0.97] " +
  "before:absolute before:inset-0 before:-z-10 before:cut before:[--cut:1rem] before:transition-colors before:duration-150 disabled:opacity-60";

const VARIANTS = {
  primary: "text-cream before:bg-clay hover:before:bg-clay-deep active:before:bg-clay-deep",
  secondary: "text-ink before:bg-linen hover:before:bg-sand active:before:bg-sand",
};

type Variant = { variant?: keyof typeof VARIANTS };
type Props = Variant & (ComponentProps<typeof Link> | (ComponentProps<"button"> & { href?: undefined }));

/** A link when given href, otherwise a button. */
export function Button({ variant = "primary", className = "", ...props }: Props) {
  const classes = `${BASE} ${VARIANTS[variant]} ${className}`;
  if (props.href !== undefined) return <Link {...props} className={classes} />;
  return <button type="button" {...props} className={classes} />;
}
