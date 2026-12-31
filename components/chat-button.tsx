import { ButtonLink } from "./button";

export function ChatButton({ href, label = "Chat on WhatsApp", className }: { href: string; label?: string; className?: string }) {
  return (
    <ButtonLink href={href} variant="whatsapp" className={className}>
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 20l1.4-4.2A8 8 0 1 1 8.6 19z" />
      </svg>
      {label}
    </ButtonLink>
  );
}
