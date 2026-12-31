const DURATION = 650;

// The site header hides on the way down the page. This brings it back so the cart can be seen.
// Gives the distance the header still has to slide down.
function showHeader(target: HTMLElement): number {
  const header = target.closest<HTMLElement>(".site-header");
  if (!header) return 0;
  const distance = Math.max(0, -header.getBoundingClientRect().top);
  header.removeAttribute("data-hidden");
  return distance;
}

function onScreen(element: Element): boolean {
  const box = element.getBoundingClientRect();
  return box.width > 0 && box.bottom > 0 && box.top < window.innerHeight;
}

// Sends a copy of the product photo in an arc to the cart icon, which then bumps.
// Decoration only: the product is already in the cart when this starts.
export function flyToCart(photo: HTMLImageElement | null) {
  const target = document.querySelector<HTMLElement>("[data-cart-target]");
  if (!target) return;
  const slide = showHeader(target);
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const bump = () =>
    target.animate([{ transform: "scale(1)" }, { transform: "scale(1.25)" }, { transform: "scale(1)" }], {
      duration: 280,
      easing: "ease-out",
    });
  if (!photo || !onScreen(photo)) {
    bump();
    return;
  }

  const from = photo.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  const size = Math.min(from.width, from.height, 160);
  const startX = from.left + (from.width - size) / 2;
  const startY = from.top + (from.height - size) / 2;
  const moveX = to.left + to.width / 2 - (startX + size / 2);
  const moveY = to.top + slide + to.height / 2 - (startY + size / 2);

  const copy = new Image();
  copy.src = photo.currentSrc || photo.src;
  copy.alt = "";
  copy.setAttribute("aria-hidden", "true");
  copy.dataset.flying = "";
  Object.assign(copy.style, {
    position: "fixed",
    left: `${startX}px`,
    top: `${startY}px`,
    width: `${size}px`,
    height: `${size}px`,
    maxWidth: "none",
    objectFit: "cover",
    clipPath: "polygon(14% 0, 100% 0, 100% 86%, 86% 100%, 0 100%, 0 14%)",
    zIndex: "100",
    pointerEvents: "none",
  });
  document.body.appendChild(copy);

  const flight = copy.animate(
    [
      { transform: "translate(0, 0) scale(1)", opacity: 1 },
      {
        transform: `translate(${moveX * 0.45}px, ${moveY * 0.6 - 50}px) scale(0.65) rotate(8deg)`,
        opacity: 1,
        offset: 0.5,
      },
      { transform: `translate(${moveX}px, ${moveY}px) scale(0.12) rotate(18deg)`, opacity: 0.5 },
    ],
    { duration: DURATION, easing: "cubic-bezier(0.45, 0, 0.4, 1)" },
  );
  flight.onfinish = () => {
    copy.remove();
    bump();
  };
  flight.oncancel = () => copy.remove();
}
