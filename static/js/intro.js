(() => {
  /*
   * "My Signature" intro — behaviour only; the animation itself is pure CSS (style.css).
   * base.html adds html.has-intro before first paint when the intro should play.
   */
  const root = document.documentElement;
  const intro = document.getElementById("intro");
  if (!root.classList.contains("has-intro")) {
    intro?.remove();
    return;
  }
  if (!intro) {
    root.classList.remove("has-intro");
    return;
  }

  const HERO_DELAY_MS = 3300; // matches html.has-intro .hero-content { animation-delay } in style.css
  let finished = false;

  // Circular light reveal needs an animatable custom property; otherwise the veil simply fades.
  if (window.CSS && typeof CSS.registerProperty === "function") root.classList.add("intro-iris");
  root.classList.add("intro-lock");

  function finish() {
    if (finished) return;
    finished = true;
    root.classList.remove("intro-lock", "intro-iris");
    intro.remove();
    document.removeEventListener("keydown", onKeydown);
  }

  function skip() {
    if (finished || intro.classList.contains("is-skipping")) return;
    root.classList.add("intro-play"); // release the start gate (base.html) so the fade-out can run
    intro.classList.add("is-skipping");
    // Bring the hero's entrance forward so it arrives as the intro fades.
    document.querySelector(".hero-content")?.getAnimations?.().forEach((animation) => {
      if (animation.animationName === "hero-arrive" && (animation.currentTime ?? 0) < HERO_DELAY_MS) {
        animation.currentTime = HERO_DELAY_MS - 150;
      }
    });
    window.setTimeout(finish, 600);
  }

  function onKeydown(event) {
    if (event.key === "Escape") skip();
  }

  document.addEventListener("keydown", onKeydown);
  intro.addEventListener("animationend", (event) => {
    if (event.target === intro && event.animationName === "intro-done") finish();
  });
  // Also finish on a timer derived from the CSS animation itself, so the page is never left
  // scroll-locked behind an invisible intro — even if this script ran after the intro ended (slow network).
  // The intro starts only when base.html adds .intro-play, so this timer is measured from that moment.
  function armFallback() {
    const ending = intro.getAnimations?.().find((animation) => animation.animationName === "intro-done");
    const remaining = ending
      ? ending.effect.getComputedTiming().endTime - (ending.currentTime ?? 0)
      : 4200; // matches the intro's total length in style.css
    window.setTimeout(finish, Math.max(0, remaining) + 50);
  }
  if (root.classList.contains("intro-play")) armFallback();
  else document.addEventListener("intro:play", armFallback, { once: true });
})();
