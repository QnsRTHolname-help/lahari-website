import type { gsap } from "gsap";

export type Opening = {
  model: Promise<ArrayBuffer>;
  signal: AbortSignal;
  ready: (built: { timeline: gsap.core.Timeline }) => void;
  fail: () => void;
};

/**
 * Plain script, not React: it must work before hydration, and if it never runs the
 * <dialog> stays closed, so the intro can not trap anyone. It only moves the dialog through
 * data-phase (none, "open", "welcome", "leave"); CSS (home.css) and, for the doors, the timeline of
 * opening-3d.ts do the motion. It downloads the model itself and hands it to intro-boot.tsx as
 * window.lahariOpening, which answers with that timeline once the scene is ready to play.
 */
export const INTRO_SCRIPT = `(function () {
  var COUNT = 900;     /* the count takes at least this long */
  var PATIENCE = 6000; /* a slower start goes on without the doors */
  var WORDS = 5;       /* seconds into the opening: the welcome comes over the room */
  var STALLED = 15000; /* an opening that stops halfway goes on to the welcome too */
  var WELCOME = 2300;
  var LEAVE = 900;
  var frame, timer, download;
  var dialog = function () { return document.getElementById("intro"); };
  var close = function () {
    var intro = dialog();
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    if (download) download.abort(); /* also frees the 3D scene */
    download = window.lahariOpening = undefined;
    if (!intro) return;
    if (intro.open) intro.close();
    intro.removeAttribute("data-phase");
    intro.removeAttribute("data-3d");
  };
  /* The dialog is gone if the visitor went back meanwhile; the timers still end in close(). */
  var phase = function (name) { var intro = dialog(); if (intro) intro.setAttribute("data-phase", name); };
  var leave = function () {
    clearTimeout(timer);
    phase("leave");
    timer = setTimeout(close, LEAVE);
  };
  /* Over the hero photo: also where every failure ends up. */
  var welcome = function () {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    if (download) download.abort();
    var intro = dialog();
    if (intro) intro.removeAttribute("data-3d");
    phase("welcome");
    timer = setTimeout(leave, WELCOME);
  };
  /* The whole model first, so the count is real. */
  var fetchModel = function (signal, progress) {
    return fetch("/opening/opening.glb", { signal: signal }).then(function (response) {
      if (!response.ok) throw new Error("No model: " + response.status);
      var total = Number(response.headers.get("content-length")), got = 0, parts = [], reader = response.body.getReader();
      var read = function () {
        return reader.read().then(function (part) {
          if (part.done) return new Blob(parts).arrayBuffer();
          parts.push(part.value);
          got += part.value.length;
          progress(total ? Math.min(1, got / total) : 1);
          return read();
        });
      };
      return read();
    });
  };
  var open = function () {
    var intro = dialog();
    close();
    var count = intro.querySelector(".intro-count");
    intro.showModal();
    /* Less motion, saved data or no WebGL 2: the welcome alone, as a fade. */
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || (navigator.connection && navigator.connection.saveData) || !window.WebGL2RenderingContext) return welcome();
    var timeline, failed = false, loaded = 0, start = performance.now();
    intro.style.setProperty("--loaded", 0);
    count.textContent = "0%";
    download = new AbortController();
    var signal = download.signal;
    var fail = function () {
      if (signal.aborted) return;
      failed = true;
      if (timeline) welcome();
    };
    var model = fetchModel(signal, function (part) { loaded = part; });
    model.catch(fail);
    window.lahariOpening = {
      model: model,
      signal: signal,
      ready: function (built) { if (!signal.aborted) timeline = built.timeline; },
      fail: fail
    };

    var tick = function (now) {
      var time = now - start;
      /* Also sooner, when the download is clearly too slow to make it. */
      if (failed || (!timeline && (time > PATIENCE || (time > 3000 && loaded < 0.35)))) return welcome();
      var part = Math.max(0, Math.min(time / COUNT, timeline ? 1 : loaded * 0.99));
      intro.style.setProperty("--loaded", part);
      count.textContent = Math.floor(part * 100) + "%";
      if (part < 1) { frame = requestAnimationFrame(tick); return; }
      intro.setAttribute("data-3d", "");
      phase("open");
      timer = setTimeout(welcome, STALLED);
      timeline.call(phase, ["welcome"], WORDS).eventCallback("onComplete", leave).play();
    };
    frame = requestAnimationFrame(tick);
  };
  var arrive = function () {
    var intro = dialog();
    if (!intro || !intro.showModal) return;
    try {
      if (sessionStorage.getItem("intro-seen")) return;
      sessionStorage.setItem("intro-seen", "1");
    } catch (error) { return; }
    open();
  };
  var inside = function (event) { return event.target.closest && event.target.closest("#intro"); };
  document.addEventListener("click", function (event) {
    if (event.target.closest(".intro-skip")) close();
  });
  /* Escape closes the dialog by itself; stop the rest too. */
  document.addEventListener("close", function (event) { if (event.target === dialog()) close(); }, true);
  /* The page keeps its scrollbar, so nothing shifts when the intro leaves. Hold it still instead. */
  document.addEventListener("wheel", function (event) { if (inside(event)) event.preventDefault(); }, { passive: false });
  document.addEventListener("keydown", function (event) {
    if (inside(event) && /^(Arrow|Page|Home|End)/.test(event.key)) event.preventDefault();
  });
  addEventListener("pageshow", function (event) { if (event.persisted) close(); });
  window.lahariArrive = arrive;
  arrive();
})();`;
