/**
 * Plain script, not React: it must work before hydration, and if it never runs the
 * <dialog> stays closed, so the intro can not trap anyone. It only moves the dialog through
 * data-phase (none, "open", "welcome", "leave"); CSS (app/home.css) does the motion.
 * The door videos come from scripts/render-doors.py.
 */
export const INTRO_SCRIPT = `(function () {
  var COUNT = 1200;    /* the count takes at least this long */
  var PATIENCE = 6000; /* a slower download goes on without the doors */
  var THROUGH = 2.15;  /* seconds into the video: past the doors, the page takes over */
  var STALLED = 5000;  /* a video that stops halfway goes on to the welcome too */
  var WELCOME = 2300;
  var LEAVE = 900;
  var frame, timer, download, address;
  var dialog = function () { return document.getElementById("intro"); };
  var close = function () {
    var intro = dialog();
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    if (download) download.abort();
    if (address) URL.revokeObjectURL(address);
    download = address = undefined;
    if (!intro) return;
    var video = intro.querySelector("video");
    video.pause();
    video.removeAttribute("src");
    video.load();
    if (intro.open) intro.close();
    intro.removeAttribute("data-phase");
  };
  /* The dialog is gone if the visitor went back meanwhile; the timers still end in close(). */
  var phase = function (name) { var intro = dialog(); if (intro) intro.setAttribute("data-phase", name); };
  var welcome = function () {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    phase("welcome");
    timer = setTimeout(function () {
      phase("leave");
      timer = setTimeout(close, LEAVE);
    }, WELCOME);
  };
  /* The whole video first, so the count is real and the doors never stall. */
  var fetchDoors = function (url, progress) {
    download = new AbortController();
    return fetch(url, { signal: download.signal }).then(function (response) {
      if (!response.ok) throw new Error("No door video: " + response.status);
      var total = Number(response.headers.get("content-length")), got = 0, parts = [], reader = response.body.getReader();
      var read = function () {
        return reader.read().then(function (part) {
          if (part.done) return new Blob(parts, { type: response.headers.get("content-type") });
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
    var video = intro.querySelector("video"), count = intro.querySelector(".intro-count");
    var name = "/doors/" + (innerWidth / innerHeight < 0.9 ? "tall" : "wide");
    /* A device that asks for less motion gets the welcome alone, as a fade. */
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { intro.showModal(); return welcome(); }
    var ready = false, failed = false, loaded = 0, start = performance.now();
    video.muted = true; /* React leaves the attribute out, and phones only autoplay silent video */
    video.style.backgroundImage = 'url("' + name + '.webp")';
    intro.style.setProperty("--loaded", 0);
    count.textContent = "0%";
    intro.showModal();

    fetchDoors(name + (video.canPlayType('video/webm; codecs="vp9"') ? ".webm" : ".mp4"), function (part) { loaded = part; })
      .then(function (blob) {
        address = URL.createObjectURL(blob);
        video.src = address;
        ready = true; /* not canplaythrough: iPhones may hold that back until play() */
      })
      .catch(function () { failed = true; });

    var watch = function () {
      if (video.currentTime >= THROUGH || video.ended) return welcome();
      frame = requestAnimationFrame(watch);
    };
    var tick = function (now) {
      var time = now - start, late = failed || time > PATIENCE;
      var part = Math.max(0, Math.min(time / COUNT, ready || late ? 1 : loaded * 0.99));
      intro.style.setProperty("--loaded", part);
      count.textContent = Math.floor(part * 100) + "%";
      if (part < 1) { frame = requestAnimationFrame(tick); return; }
      if (!ready) return welcome();
      phase("open");
      timer = setTimeout(welcome, STALLED);
      /* Low power mode can refuse to play: then straight to the welcome. */
      video.play().then(function () { frame = requestAnimationFrame(watch); }, function () { if (intro.open) welcome(); });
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
