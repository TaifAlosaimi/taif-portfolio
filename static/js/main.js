(() => {
  document.addEventListener("DOMContentLoaded", () => {
    const year = document.getElementById("current-year");
    if (year) year.textContent = new Date().getFullYear();

    const revealTargets = () => {
      const targets = document.querySelectorAll(".reveal:not(.is-visible)");
      if (!("IntersectionObserver" in window)) {
        targets.forEach((target) => target.classList.add("is-visible"));
        return;
      }
      const observer = new IntersectionObserver((entries, currentObserver) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            currentObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
      targets.forEach((target) => observer.observe(target));
    };

    revealTargets();
    document.addEventListener("portfolio:projectsrendered", revealTargets);

    const sectionMotion = window.matchMedia("(prefers-reduced-motion: no-preference)").matches;
    if (sectionMotion && "IntersectionObserver" in window) {
      document.documentElement.classList.add("has-section-motion");
      const sections = document.querySelectorAll(".section-shell");
      const sectionObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-inview");
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.08, rootMargin: "0px 0px -8% 0px" });
      sections.forEach((section) => sectionObserver.observe(section));
    }

    /* Numbers section — each achievement counts up once, when it enters the viewport */
    const numbersSection = document.querySelector(".numbers-section");
    if (numbersSection) {
      const numberRows = numbersSection.querySelectorAll(".number-row");
      const numbersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      // Without motion (or IntersectionObserver) the final values already in the HTML simply stay.
      if (!numbersReducedMotion && "IntersectionObserver" in window && numberRows.length) {
        const REPEAT_EVERY_MS = 8000; // a new cycle starts this long after the previous one
        const RETURN_MS = 600;        // smooth glide back to the starting value before counting up again
        const values = Array.from(numbersSection.querySelectorAll("[data-count-to]"));
        const frames = new Map();     // element -> active requestAnimationFrame id
        const current = new Map();    // element -> value currently shown

        const formatCount = (element, value) => value.toFixed(Number(element.dataset.decimals || 0));
        const startOf = (element) => Number(element.dataset.countFrom || 0);
        const endOf = (element) => Number(element.dataset.countTo);
        const show = (element, value) => {
          current.set(element, value);
          element.textContent = formatCount(element, value);
        };

        // Tween one value; any tween already running on the element is replaced.
        const tween = (element, from, to, duration, ease, done) => {
          window.cancelAnimationFrame(frames.get(element));
          const startTime = performance.now();
          const update = (now) => {
            const progress = Math.min(Math.max((now - startTime) / duration, 0), 1);
            show(element, from + (to - from) * ease(progress));
            if (progress < 1) {
              frames.set(element, window.requestAnimationFrame(update));
            } else {
              frames.delete(element);
              show(element, to);
              if (done) done();
            }
          };
          frames.set(element, window.requestAnimationFrame(update));
        };
        const easeOut = (t) => 1 - Math.pow(1 - t, 4);
        const easeInOut = (t) => (t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

        const countUp = (element) =>
          tween(element, startOf(element), endOf(element), Number(element.dataset.countDuration || 1700), easeOut);
        const replay = (element) =>
          tween(element, current.get(element) ?? endOf(element), startOf(element), RETURN_MS, easeInOut, () => countUp(element));

        document.documentElement.classList.add("has-numbers-motion");
        values.forEach((element) => show(element, startOf(element)));

        // First visit: each row counts up as it enters view (and lights its motif).
        const numbersObserver = new IntersectionObserver((entries, observer) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add("is-live");
            entry.target.querySelectorAll("[data-count-to]").forEach(countUp);
            observer.unobserve(entry.target);
          });
        }, { threshold: 0.3 });
        numberRows.forEach((row) => numbersObserver.observe(row));

        // Repeat: only while the section is on screen. Leaving it clears the timer and settles every
        // value on its final number; coming back replays straight away and resumes the 8s rhythm.
        let repeatTimer = null;
        let hasBeenSeen = false;
        // Only rows that have already had their first count-up take part in the repeat.
        const liveValues = () => values.filter((element) => element.closest(".number-row")?.classList.contains("is-live"));
        const scheduleRepeat = () => {
          window.clearTimeout(repeatTimer);
          repeatTimer = window.setTimeout(() => {
            liveValues().forEach(replay);
            scheduleRepeat();
          }, REPEAT_EVERY_MS);
        };
        const stopRepeat = () => {
          window.clearTimeout(repeatTimer);
          repeatTimer = null;
          liveValues().forEach((element) => {
            window.cancelAnimationFrame(frames.get(element));
            frames.delete(element);
            show(element, endOf(element));
          });
        };
        const repeatObserver = new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              if (hasBeenSeen) liveValues().forEach(replay);
              hasBeenSeen = true;
              scheduleRepeat();
            } else if (repeatTimer !== null) {
              stopRepeat();
            }
          });
        }, { threshold: 0.15 });
        repeatObserver.observe(numbersSection);
      }
    }

    const header = document.querySelector(".site-header");
    const updateHeader = () => header?.classList.toggle("is-scrolled", window.scrollY > 36);
    updateHeader();
    window.addEventListener("scroll", updateHeader, { passive: true });

    const video = document.querySelector(".hero-video");
    if (video) {
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reducedMotion) {
        video.pause();
      } else {
        video.play().catch(() => {
          // Poster remains visible if autoplay is blocked by the browser.
        });
      }
    }
  });
})();
