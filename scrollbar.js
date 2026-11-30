/* =========================================================
   AUDIKITE — UNIVERSAL CYAN GLASS AUTO-HIDE SCROLLBAR
   100% native scrolling (zero scroll-hijacking, all devices)
========================================================= */
(function () {
  if (window.__audikiteScrollbarInit) return;
  window.__audikiteScrollbarInit = true;

  function initScrollbar() {
    // 1. Inject styles once (identical across desktop & mobile, zero hover effects)
    const style = document.createElement("style");
    style.id = "ak-scrollbar-styles";
    style.textContent = `
      html,
      body {
        scrollbar-width: none;
        -ms-overflow-style: none;
      }

      html::-webkit-scrollbar,
      body::-webkit-scrollbar {
        display: none;
        width: 0;
        height: 0;
      }

      #ak-scrollbar-track {
        position: fixed;
        top: 10px;
        right: 0;
        bottom: 10px;
        width: 14px;
        z-index: 9990;
        pointer-events: none;
        user-select: none;
        -webkit-user-select: none;
        transition: opacity 0.35s ease;
      }

      #ak-scrollbar-track.ak-sb-disabled {
        display: none;
      }

      body.menu-open #ak-scrollbar-track {
        opacity: 0 !important;
      }

      #ak-scrollbar-thumb {
        position: absolute;
        top: 0;
        right: 4px;
        width: 6px;
        border-radius: 999px;
        background: linear-gradient(
          180deg,
          rgba(0, 229, 255, 0.34) 0%,
          rgba(0, 229, 255, 0.14) 100%
        );
        border: 1px solid rgba(0, 229, 255, 0.52);
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
        box-shadow:
          inset 0 1px 0 rgba(255, 255, 255, 0.3),
          0 0 14px rgba(0, 229, 255, 0.22);
        opacity: 0;
        pointer-events: none;
        cursor: grab;
        will-change: transform, opacity;
        transition: opacity 0.45s cubic-bezier(0.25, 1, 0.5, 1);
      }

      #ak-scrollbar-track.ak-sb-visible #ak-scrollbar-thumb {
        opacity: 1;
        pointer-events: auto;
      }

      #ak-scrollbar-track.ak-sb-dragging #ak-scrollbar-thumb {
        cursor: grabbing;
      }

      body.ak-sb-no-select {
        user-select: none !important;
        -webkit-user-select: none !important;
      }
    `;
    document.head.appendChild(style);

    // 2. Create track & cyan glassy capsule thumb
    const track = document.createElement("div");
    track.id = "ak-scrollbar-track";
    track.setAttribute("aria-hidden", "true");

    const thumb = document.createElement("div");
    thumb.id = "ak-scrollbar-thumb";
    track.appendChild(thumb);
    document.body.appendChild(track);

    let hideTimer = null;
    let isDragging = false;
    let dragStartY = 0;
    let dragStartScrollY = 0;
    let rafPending = false;

    function getMetrics() {
      const doc = document.documentElement;
      const viewH = window.innerHeight;
      const scrollH = Math.max(doc.scrollHeight, document.body.scrollHeight);
      const maxScroll = Math.max(0, scrollH - viewH);
      const trackH = track.clientHeight || Math.max(0, viewH - 20);
      const thumbH = maxScroll > 0
        ? Math.max(44, Math.min(trackH * 0.65, Math.round((viewH / scrollH) * trackH)))
        : 0;
      return { viewH, scrollH, maxScroll, trackH, thumbH };
    }

    function updateThumb() {
      rafPending = false;

      const { maxScroll, trackH, thumbH } = getMetrics();

      if (maxScroll <= 2) {
        track.classList.add("ak-sb-disabled");
        track.classList.remove("ak-sb-visible");
        return;
      }

      track.classList.remove("ak-sb-disabled");

      const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      const maxTravel = Math.max(0, trackH - thumbH);
      const thumbY = progress * maxTravel;

      thumb.style.height = `${thumbH}px`;
      thumb.style.transform = `translate3d(0, ${thumbY}px, 0)`;
    }

    function scheduleUpdate() {
      if (rafPending) return;
      rafPending = true;
      requestAnimationFrame(updateThumb);
    }

    function showScrollbar() {
      const { maxScroll } = getMetrics();
      if (maxScroll <= 2) return;

      track.classList.add("ak-sb-visible");
      clearTimeout(hideTimer);

      if (!isDragging) {
        hideTimer = setTimeout(() => {
          if (!isDragging) {
            track.classList.remove("ak-sb-visible");
          }
        }, 1100);
      }
    }

    // 3. Scroll & resize listeners
    window.addEventListener("scroll", () => {
      scheduleUpdate();
      showScrollbar();
    }, { passive: true });

    window.addEventListener("resize", scheduleUpdate);
    window.addEventListener("pageshow", scheduleUpdate);

    // Watch dynamic height changes (opening ? helpers, search bar, etc.)
    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(scheduleUpdate);
      ro.observe(document.documentElement);
      ro.observe(document.body);
    }

    // 4. Drag-to-scroll on thumb (mouse & touch via Pointer Events)
    thumb.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      e.preventDefault();
      e.stopPropagation();
      isDragging = true;
      dragStartY = e.clientY;
      dragStartScrollY = window.scrollY;
      clearTimeout(hideTimer);
      track.classList.add("ak-sb-visible", "ak-sb-dragging");
      document.body.classList.add("ak-sb-no-select");
      if (thumb.setPointerCapture) thumb.setPointerCapture(e.pointerId);
    });

    window.addEventListener("pointermove", (e) => {
      if (!isDragging) return;
      const { maxScroll, trackH, thumbH } = getMetrics();
      const maxTravel = Math.max(1, trackH - thumbH);
      const deltaY = e.clientY - dragStartY;
      const scrollDelta = (deltaY / maxTravel) * maxScroll;
      window.scrollTo({
        top: Math.min(maxScroll, Math.max(0, dragStartScrollY + scrollDelta)),
        behavior: "instant"
      });
    });

    function stopDrag() {
      if (!isDragging) return;
      isDragging = false;
      track.classList.remove("ak-sb-dragging");
      document.body.classList.remove("ak-sb-no-select");
      showScrollbar();
    }

    window.addEventListener("pointerup", stopDrag);
    window.addEventListener("pointercancel", stopDrag);

    updateThumb();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initScrollbar);
  } else {
    initScrollbar();
  }
})();