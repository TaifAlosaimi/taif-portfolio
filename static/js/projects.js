(() => {
  /*
   * Projects timeline — interaction layer.
   * The four projects are rendered in home.html and translated by language.js
   * (data-en / data-ar). This script only adds the interactive behaviour:
   *   • the timeline line fills as the visitor scrolls through the projects,
   *   • the project in view gets an active marker and an active navigator pill,
   *   • navigator pills scroll to their project, clear of the fixed header and sticky navigator.
   */
  document.addEventListener("DOMContentLoaded", () => {
    const timeline = document.getElementById("project-list");
    const nav = document.querySelector(".timeline-nav");
    if (!timeline) return;

    const entries = Array.from(timeline.querySelectorAll("[data-timeline-entry]"));
    const links = Array.from(document.querySelectorAll("[data-timeline-link]"));
    if (!entries.length) return;

    const header = document.querySelector(".site-header");
    let activeIndex = -1;
    let ticking = false;

    const stickyOffset = () => (header?.offsetHeight || 0) + (nav?.offsetHeight || 0) + 24;

    function setActive(index) {
      if (index === activeIndex) return;
      activeIndex = index;
      entries.forEach((entry, i) => entry.classList.toggle("is-active", i === index));
      links.forEach((link, i) => {
        const isActive = i === index;
        link.classList.toggle("is-active", isActive);
        if (isActive) {
          link.setAttribute("aria-current", "true");
          // Keep the active pill visible when the navigator scrolls horizontally on small screens.
          if (nav && nav.scrollWidth > nav.clientWidth) {
            const navBox = nav.getBoundingClientRect();
            const linkBox = link.getBoundingClientRect();
            if (linkBox.left < navBox.left || linkBox.right > navBox.right) {
              nav.scrollLeft += linkBox.left - navBox.left - (navBox.width - linkBox.width) / 2;
            }
          }
        } else {
          link.removeAttribute("aria-current");
        }
      });
    }

    function update() {
      ticking = false;
      const anchor = window.innerHeight * 0.45;
      const box = timeline.getBoundingClientRect();

      const progress = Math.min(Math.max((anchor - box.top) / Math.max(box.height, 1), 0), 1);
      timeline.style.setProperty("--timeline-progress", progress.toFixed(4));

      let current = -1;
      entries.forEach((entry, i) => {
        if (entry.getBoundingClientRect().top <= anchor) current = i;
      });
      setActive(current);
    }

    function requestUpdate() {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    }

    links.forEach((link) => {
      link.addEventListener("click", (event) => {
        const target = document.querySelector(link.getAttribute("href"));
        if (!target) return;
        event.preventDefault();
        const top = target.getBoundingClientRect().top + window.scrollY - stickyOffset();
        window.scrollTo({ top: Math.max(top, 0) }); // smoothness follows the site's CSS scroll-behavior / reduced-motion setting
        history.replaceState(null, "", link.getAttribute("href"));
      });
    });

    function translateNavLabel(language) {
      const label = nav?.dataset[language === "ar" ? "arLabel" : "enLabel"];
      if (label) nav.setAttribute("aria-label", label);
    }

    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate);
    document.addEventListener("portfolio:languagechange", (event) => {
      translateNavLabel(event.detail?.language);
      requestUpdate(); // text length changes between languages, so positions are recalculated
    });

    translateNavLabel(document.documentElement.lang);
    update();

    /* Project images — gentle 3D tilt toward the pointer, with the light following it.
       Mouse/trackpad only; touch devices get the CSS press feedback instead. */
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const MAX_TILT_DEG = 3;
    timeline.querySelectorAll(".media-frame").forEach((frame) => {
      let frameId = 0;
      frame.addEventListener("pointermove", (event) => {
        if (event.pointerType !== "mouse" || !finePointer.matches || reducedMotion.matches) return;
        const box = frame.getBoundingClientRect();
        const x = (event.clientX - box.left) / box.width;
        const y = (event.clientY - box.top) / box.height;
        window.cancelAnimationFrame(frameId);
        frameId = window.requestAnimationFrame(() => {
          frame.style.setProperty("--tilt-y", `${((x - 0.5) * 2 * MAX_TILT_DEG).toFixed(2)}deg`);
          frame.style.setProperty("--tilt-x", `${((0.5 - y) * 2 * MAX_TILT_DEG).toFixed(2)}deg`);
          frame.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
          frame.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
        });
      });
      frame.addEventListener("pointerleave", () => {
        window.cancelAnimationFrame(frameId);
        ["--tilt-x", "--tilt-y", "--mx", "--my"].forEach((property) => frame.style.removeProperty(property));
      });
    });
    // iOS Safari only applies :active (the press feedback) when a touch listener is present.
    document.addEventListener("touchstart", () => {}, { passive: true });
  });
})();
