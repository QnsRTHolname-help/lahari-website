import { IntroBoot } from "./intro-boot";
import { INTRO_SCRIPT } from "./intro-script";

/** Seen once per visit: two closed doors that open onto the page already waiting behind them. */
export function Intro({ welcome, skip }: { welcome: string; skip: string }) {
  return (
    <>
      <dialog id="intro" className="intro" aria-label={welcome} data-lenis-prevent suppressHydrationWarning>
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
