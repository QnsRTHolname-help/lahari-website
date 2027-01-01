import { buttonClass } from "../button";
import { Photo } from "./photo";
import { IntroBoot } from "./intro-boot";
import { INTRO_SCRIPT } from "./intro-script";

type Props = { welcome: string; skip: string; photo: string };

/** Seen once per visit: the closed doors and the count, the walk through them, the welcome, then the page. */
export function Intro({ welcome, skip, photo }: Props) {
  return (
    <>
      <dialog id="intro" className="intro" aria-label={welcome} suppressHydrationWarning>
        {/* The hero again, in the same place, so the page takes over without a jump. */}
        <div className="hero-photo intro-photo">
          <Photo photo={photo} sizes="100vw" />
        </div>
        <video className="intro-doors" muted playsInline aria-hidden="true" suppressHydrationWarning />
        <div className="intro-loader" aria-hidden="true">
          <svg viewBox="0 0 120 120" width="112" height="112">
            <polygon points="30,8 112,8 112,90 90,112 8,112 8,30" pathLength="1" />
          </svg>
          <span className="intro-count" suppressHydrationWarning>
            0%
          </span>
        </div>
        <div className="hero-words intro-words">
          <p className="intro-welcome page text-display lg:text-display-wide">{welcome}</p>
        </div>
        <button type="button" className={buttonClass("secondary", "intro-skip")} autoFocus>
          {skip}
        </button>
      </dialog>
      <script dangerouslySetInnerHTML={{ __html: INTRO_SCRIPT }} />
      <IntroBoot script={INTRO_SCRIPT} />
    </>
  );
}
