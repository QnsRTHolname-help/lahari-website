// The site's polygon is a dovetail, the joint that locks two pieces of wood together.
// A tail on one photo fits the socket in the next. Sizes come from tokens in globals.css.
export type Joint = { tail?: "right" | "bottom"; socket?: "left" | "top" };

const D = "var(--joint-depth)";
const GAP = "var(--joint-gap)";
const NECK = "var(--joint-neck)"; // half the narrow end
const END = "var(--joint-end)"; // half the wide end

// Where the photo's edge sits: the tail sticks out past it, inside the same box.
const edge = `calc(100% - ${D})`;
const mid = (sign: "+" | "-", half: string, extra = "0px") => `calc(50% ${sign} (${half} + ${extra}))`;

export function jointPath({ tail, socket }: Joint): string {
  const right = tail === "right" ? edge : "100%";
  const bottom = tail === "bottom" ? edge : "100%";
  const points = ["0 0"];

  if (socket === "top") {
    points.push(
      `${mid("-", NECK, GAP)} 0`,
      `${mid("-", END, GAP)} ${D}`,
      `${mid("+", END, GAP)} ${D}`,
      `${mid("+", NECK, GAP)} 0`,
    );
  }
  points.push(`${right} 0`);
  if (tail === "right") {
    points.push(
      `${right} ${mid("-", NECK)}`,
      `100% ${mid("-", END)}`,
      `100% ${mid("+", END)}`,
      `${right} ${mid("+", NECK)}`,
    );
  }
  points.push(`${right} ${bottom}`);
  if (tail === "bottom") {
    points.push(
      `${mid("+", NECK)} ${bottom}`,
      `${mid("+", END)} 100%`,
      `${mid("-", END)} 100%`,
      `${mid("-", NECK)} ${bottom}`,
    );
  }
  points.push(`0 ${bottom}`);
  if (socket === "left") {
    points.push(
      `0 ${mid("+", NECK, GAP)}`,
      `${D} ${mid("+", END, GAP)}`,
      `${D} ${mid("-", END, GAP)}`,
      `0 ${mid("-", NECK, GAP)}`,
    );
  }
  return `polygon(${points.join(", ")})`;
}
