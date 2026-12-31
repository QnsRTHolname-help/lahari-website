import Link from "next/link";

/** Type only, until the client sends a logo file. The first word of the name leads. */
export function Wordmark({ name }: { name: string }) {
  const [first, ...rest] = name.split(" ");
  return (
    <Link href="/" className="flex min-h-12 flex-col justify-center leading-none">
      <span className="text-[1.75rem] font-bold leading-none font-stretch-expanded">{first}</span>{" "}
      <span className="mt-0.5 text-base leading-none">{rest.join(" ")}</span>
    </Link>
  );
}
