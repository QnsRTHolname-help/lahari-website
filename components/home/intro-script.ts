/**
 * Plain script, not React: it must work before hydration, and if it never runs the
 * <dialog> stays closed, so the intro can not trap anyone. CSS (app/home.css) does the motion.
 */
export const INTRO_SCRIPT = `(function () {
  var html = document.documentElement;
  var timer;
  var dialog = function () { return document.getElementById("intro"); };
  var close = function () {
    var intro = dialog();
    clearTimeout(timer);
    if (!intro) return;
    var grown = intro.querySelector(".intro-grow");
    if (grown) grown.remove();
    intro.removeAttribute("data-leaving");
    if (intro.open) intro.close();
  };
  var open = function () {
    var intro = dialog();
    if (!intro || !intro.showModal) return;
    close();
    void intro.offsetWidth; // so the animations start over
    intro.showModal();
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
  /* The chosen photo grows to fill the screen, then its page loads. */
  var go = function (card) {
    var intro = dialog(), image = card.querySelector("img"), box = card.getBoundingClientRect();
    var grown = image.cloneNode();
    grown.className = "intro-grow";
    intro.appendChild(grown);
    var from = "inset(" + box.top + "px " + (innerWidth - box.right) + "px " + (innerHeight - box.bottom) + "px " + box.left + "px)";
    var leave = function () { location.href = card.getAttribute("href"); };
    grown.animate(
      [{ clipPath: from }, { clipPath: "inset(0px 0px 0px 0px)" }],
      { duration: 600, easing: "cubic-bezier(0.32, 0.72, 0, 1)", fill: "forwards" }
    ).finished.then(leave, leave);
    timer = setTimeout(close, 6000);
  };
  document.addEventListener("click", function (event) {
    var hit = function (selector) { return event.target.closest(selector); };
    if (!hit("#intro")) return;
    if (hit(".intro-skip")) return close();
    var card = hit("a.intro-card");
    if (card) {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !card.animate) return;
      event.preventDefault();
      if (!hit("#intro").querySelector(".intro-grow")) go(card);
      return;
    }
    if (hit("[data-close]")) {
      dialog().setAttribute("data-leaving", "");
      timer = setTimeout(close, 800);
    }
  });
  addEventListener("pageshow", function (event) { if (event.persisted) close(); });
  window.lahariArrive = arrive;
  arrive();
})();`;
