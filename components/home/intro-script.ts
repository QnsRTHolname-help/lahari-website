/**
 * Plain script, not React: it must work before hydration, and if it never runs the
 * <dialog> stays closed, so the intro can not trap anyone. CSS (app/(home)/home.css) does the motion.
 */
export const INTRO_SCRIPT = `(function () {
  var timer;
  var dialog = function () { return document.getElementById("intro"); };
  var close = function () {
    var intro = dialog();
    clearTimeout(timer);
    if (intro && intro.open) intro.close();
  };
  var open = function () {
    var intro = dialog();
    if (!intro || !intro.showModal) return;
    close();
    void intro.offsetWidth; // so the animations start over
    intro.showModal();
    timer = setTimeout(close, 4200); // when the CSS walk through the doorway ends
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
  document.addEventListener("click", function (event) {
    if (event.target.closest("#intro .intro-skip")) close();
  });
  addEventListener("pageshow", function (event) { if (event.persisted) close(); });
  window.lahariArrive = arrive;
  arrive();
})();`;
