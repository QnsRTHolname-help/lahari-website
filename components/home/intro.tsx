import type { CSSProperties } from "react";
import { IntroBoot } from "./intro-boot";
import { INTRO_SCRIPT } from "./intro-script";

type Choice = { label: string; photo: string; href?: string };
type Props = {
  welcome: string;
  question: string;
  skip: string;
  backdrop: string;
  choices: Choice[];
};

/** Seen once per visit: the closed doors, their opening, the welcome, then the choice. */
export function Intro({ welcome, question, skip, backdrop, choices }: Props) {
  return (
    <>
      <dialog id="intro" className="intro" aria-labelledby="intro-question" data-lenis-prevent suppressHydrationWarning>
        <div className="intro-inside" style={{ "--backdrop": `url("${backdrop}")` } as CSSProperties}>
          <p className="intro-welcome">
            {welcome.split(" ").map((word, i) => (
              <span key={i} style={{ "--word": i } as CSSProperties}>
                {word}{" "}
              </span>
            ))}
          </p>
          <div className="intro-choose">
            <h2 id="intro-question" className="text-title font-semibold">
              {question}
            </h2>
            <ul className="intro-cards">
              {choices.map(({ label, photo, href }) => {
                const content = (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element -- resized on upload */}
                    <img src={photo} alt="" loading="lazy" />
                    <span>{label}</span>
                  </>
                );
                return (
                  <li key={label}>
                    {href ? (
                      <a href={href} className="intro-card cut">
                        {content}
                      </a>
                    ) : (
                      <button type="button" data-close className="intro-card cut">
                        {content}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
        <div className="intro-doorway" aria-hidden="true">
          <div className="intro-light" />
          {["left", "right"].map((side) => (
            <div key={side} className={`intro-door intro-door-${side}`}>
              <span className="intro-panel" />
              <span className="intro-panel" />
              <span className="intro-panel" />
              <span className="intro-handle" />
            </div>
          ))}
          <div className="intro-loader">
            <svg viewBox="0 0 120 120" width="96" height="96">
              <polygon points="30,8 112,8 112,90 90,112 8,112 8,30" pathLength="1" />
            </svg>
            <span className="intro-count" />
          </div>
        </div>
        <button type="button" className="intro-skip" autoFocus>
          {skip}
        </button>
      </dialog>
      <script dangerouslySetInnerHTML={{ __html: INTRO_SCRIPT }} />
      <IntroBoot script={INTRO_SCRIPT} />
    </>
  );
}
