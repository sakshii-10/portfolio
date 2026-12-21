/* Extra motion for the site:
   1. A glowing pulse that keeps flowing along the hero's rising graph lines
      after they have drawn in.
   2. A custom cursor: a small dot that sits exactly on the pointer, paired
      with the site's trailing ring. The normal arrow is hidden.
   3. The nav (and its progress bar) turns light over dark sections and
      dark over light ones. */
(() => {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  // Wait for the React app to render the hero.
  function whenReady(selector, fn, tries = 0) {
    const found = document.querySelectorAll(selector);
    if (found.length) return fn(found);
    if (tries < 100) setTimeout(() => whenReady(selector, fn, tries + 1), 100);
  }

  // ---------- 1. Flowing pulses on the hero graph lines ----------
  if (!reduced) {
    whenReady("[data-line]", (lines) => {
      // Let the draw-in animation finish first.
      setTimeout(() => {
        lines.forEach((line, i) => {
          const len = line.getTotalLength();
          const pulse = line.cloneNode(false);
          pulse.removeAttribute("data-line");
          pulse.removeAttribute("style");
          pulse.setAttribute("class", "line-pulse");
          pulse.setAttribute("stroke", "var(--color-lavender)");
          pulse.setAttribute("stroke-opacity", "0.9");
          pulse.setAttribute("stroke-width", "2");
          pulse.setAttribute("stroke-linecap", "round");
          const seg = Math.max(90, len * 0.09);
          pulse.style.strokeDasharray = `${seg} ${len + seg}`;
          line.after(pulse);
          pulse.animate(
            [{ strokeDashoffset: seg }, { strokeDashoffset: -len }],
            { duration: 3600 + i * 700, delay: i * 400, iterations: Infinity, easing: "ease-in-out" }
          );
          // The line itself breathes gently.
          line.animate(
            [{ strokeOpacity: 0.18 }, { strokeOpacity: 0.42 }, { strokeOpacity: 0.18 }],
            { duration: 4000 + i * 700, iterations: Infinity, easing: "ease-in-out" }
          );
        });
      }, 1400);
    });

    // The thin line at the bottom of the hero: a pulse runs along it too.
    whenReady("[data-bottom-line]", ([line]) => {
      setTimeout(() => {
        const len = line.getTotalLength();
        const pulse = line.cloneNode(false);
        pulse.removeAttribute("data-bottom-line");
        pulse.removeAttribute("style");
        pulse.setAttribute("class", "line-pulse");
        pulse.setAttribute("stroke", "var(--color-on-deep)");
        pulse.setAttribute("stroke-width", "2.5");
        pulse.setAttribute("stroke-linecap", "round");
        pulse.style.strokeDasharray = `60 ${len + 60}`;
        line.after(pulse);
        pulse.animate(
          [{ strokeDashoffset: 60 }, { strokeDashoffset: -len }],
          { duration: 2800, delay: 200, iterations: Infinity, easing: "ease-in-out" }
        );
      }, 1800);
    });
  }

  // ---------- Nav tone: light over dark sections, dark over light ones ----------
  const DARK_IDS = ["home", "impact", "work"];
  let toneQueued = false;
  function setTone() {
    toneQueued = false;
    const hdr = document.querySelector(".hdr");
    if (!hdr) return;
    const y = hdr.getBoundingClientRect().top + hdr.offsetHeight / 2;
    const dark = document.documentElement.getAttribute("data-theme") === "dark";
    let tone = "light";
    if (dark) {
      for (const id of DARK_IDS) {
        const el = document.getElementById(id);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (y >= r.top && y < r.bottom) { tone = "dark"; break; }
      }
    }
    if (hdr.dataset.over !== tone) hdr.dataset.over = tone;
    const home = document.getElementById("home");
    const atHome = home && home.getBoundingClientRect().bottom > y + 40 ? "1" : "0";
    if (hdr.dataset.home !== atHome) hdr.dataset.home = atHome;
  }
  const queueTone = () => { if (!toneQueued) { toneQueued = true; requestAnimationFrame(setTone); } };
  whenReady(".hdr", () => {
    setTone();
    window.addEventListener("scroll", queueTone, { passive: true });
    window.addEventListener("resize", queueTone);
    window.addEventListener("themechange", queueTone);
    // React can re-render the nav when it turns into a pill; keep the tone.
    new MutationObserver(queueTone).observe(document.querySelector(".hdr").parentNode, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
  });

  // ---------- 2. Custom cursor ----------
  if (finePointer && !reduced) {
    const dot = document.createElement("div");
    dot.className = "cursor-dot";
    dot.setAttribute("aria-hidden", "true");
    document.body.appendChild(dot);
    document.documentElement.classList.add("custom-cursor");

    const HOVER = 'a, button, [role="button"], [role="tab"], [role="switch"], summary, input, label, select, textarea';
    window.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") return;
      dot.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
      dot.classList.add("on");
      const over = e.target instanceof Element && e.target.closest(HOVER);
      dot.classList.toggle("over", !!over);
    }, { passive: true });
    window.addEventListener("pointerdown", () => dot.classList.add("down"));
    window.addEventListener("pointerup", () => dot.classList.remove("down"));
    document.documentElement.addEventListener("pointerleave", () => dot.classList.remove("on"));
    window.addEventListener("blur", () => dot.classList.remove("on"));
  }
})();
