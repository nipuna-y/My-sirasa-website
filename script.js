document.addEventListener("DOMContentLoaded", () => {
  const navLinks = [...document.querySelectorAll(".nav a")];
  const slides = [...document.querySelectorAll(".slide")];
  const dots = [...document.querySelectorAll(".dot")];
  const prev = document.querySelector(".prev");
  const next = document.querySelector(".next");

  if (!slides.length || !dots.length) return;

  const DURATION = 5000;
  const TRANSITION = 900;

  let current = 0;
  let progressFrame = null;
  let autoplayTimer = null;
  let transitioning = false;

  function stopTimers() {
    if (progressFrame) cancelAnimationFrame(progressFrame);
    if (autoplayTimer) clearTimeout(autoplayTimer);
    progressFrame = null;
    autoplayTimer = null;
  }

  function updatePagination() {
    dots.forEach((dot, i) => {
      dot.classList.toggle("active", i === current);
      dot.classList.remove("loading");
      dot.style.setProperty("--progress", "0%");
    });

    const activeDot = dots[current];
    if (activeDot) {
      void activeDot.offsetWidth;
      activeDot.classList.add("loading");
    }
  }

  function startPagination() {
    if (progressFrame) cancelAnimationFrame(progressFrame);

    const activeDot = dots[current];
    if (!activeDot) return;

    const started = performance.now();

    function tick(now) {
      const progress = Math.min((now - started) / DURATION, 1);

      activeDot.style.setProperty(
        "--progress",
        `${(progress * 100).toFixed(2)}%`
      );

      if (progress < 1) {
        progressFrame = requestAnimationFrame(tick);
      } else {
        progressFrame = null;

        // The pagination is the trigger for the carousel movement.
        // Do NOT start the next slide until the red bar has reached 100%.
        goTo(current + 1, "next");
      }
    }

    progressFrame = requestAnimationFrame(tick);
  }

  function startAutoplay() {
    if (autoplayTimer) clearTimeout(autoplayTimer);

    // Safety fallback only; normal movement is triggered by pagination.
    autoplayTimer = setTimeout(() => {
      if (!transitioning) goTo(current + 1, "next");
    }, DURATION + 250);
  }

  function initialLoad() {
    current = 0;

    // IMPORTANT:
    // The first banner is already on the carousel on initial page load.
    // There is NO slide-in animation here.
    slides.forEach((slide, i) => {
      slide.classList.remove("active", "leaving");
      slide.style.transition = "none";
      slide.style.transform =
        i === 0 ? "translate3d(0,0,0)" : "translate3d(100%,0,0)";
      slide.style.zIndex = i === 0 ? "2" : "1";
    });

    slides[0].classList.add("active");
    slides[0].style.transform = "translate3d(0,0,0)";

    updatePagination();

    // Keep the first banner still, then begin ONLY the pagination timer.
    requestAnimationFrame(() => {
      slides.forEach(slide => {
        slide.style.transition = "";
      });

      startPagination();
      startAutoplay();
    });
  }

  function goTo(index, direction = "next") {
    if (transitioning) return;

    const target = (index + slides.length) % slides.length;
    if (target === current) return;

    stopTimers();
    transitioning = true;

    const outgoing = slides[current];
    const incoming = slides[target];

    // Reset only slides that are not involved in this transition.
    slides.forEach((slide, i) => {
      if (i !== current && i !== target) {
        slide.classList.remove("active", "leaving");
        slide.style.transition = "none";
        slide.style.transform = "translate3d(100%,0,0)";
        slide.style.zIndex = "1";
      }
    });

    // Current banner remains visible at the starting point.
    outgoing.classList.add("active");
    outgoing.classList.remove("leaving");
    outgoing.style.transition = "none";
    outgoing.style.transform = "translate3d(0,0,0)";
    outgoing.style.zIndex = "2";

    // Next banner is completely outside the right side BEFORE animation.
    incoming.classList.add("active");
    incoming.classList.remove("leaving");
    incoming.style.transition = "none";
    incoming.style.transform =
      direction === "prev"
        ? "translate3d(-100%,0,0)"
        : "translate3d(100%,0,0)";
    incoming.style.zIndex = "3";

    // Force the browser to paint the start positions.
    void outgoing.offsetWidth;
    void incoming.offsetWidth;

    // Change pagination state at the same moment the slide transition begins.
    current = target;
    updatePagination();

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const easing =
          `transform ${TRANSITION}ms cubic-bezier(0.22, 1, 0.36, 1)`;

        outgoing.style.transition = easing;
        incoming.style.transition = easing;

        if (direction === "prev") {
          // LEFT arrow: previous banner enters from the LEFT,
          // current banner exits to the RIGHT.
          outgoing.style.transform = "translate3d(100%,0,0)";
          incoming.style.transform = "translate3d(0,0,0)";
        } else {
          // RIGHT arrow: next banner enters from the RIGHT,
          // current banner exits to the LEFT.
          outgoing.style.transform = "translate3d(-100%,0,0)";
          incoming.style.transform = "translate3d(0,0,0)";
        }
      });
    });

    setTimeout(() => {
      slides.forEach((slide, i) => {
        if (i !== current) {
          slide.classList.remove("active", "leaving");
          slide.style.transition = "none";
          slide.style.transform = "translate3d(100%,0,0)";
          slide.style.zIndex = "1";
        }
      });

      const active = slides[current];
      active.classList.add("active");
      active.classList.remove("leaving");
      active.style.transition = "";
      active.style.transform = "translate3d(0,0,0)";
      active.style.zIndex = "2";

      transitioning = false;

      // Only now does the new banner's pagination begin.
      startPagination();
      startAutoplay();
    }, TRANSITION + 30);
  }

  dots.forEach((dot, index) => {
    dot.addEventListener("click", () => {
      if (!transitioning && index !== current) {
        goTo(index, index < current ? "prev" : "next");
      }
    });
  });

  if (prev) {
    prev.addEventListener("click", () => {
      if (!transitioning) goTo(current - 1, "prev");
    });
  }

  if (next) {
    next.addEventListener("click", () => {
      if (!transitioning) goTo(current + 1, "next");
    });
  }

  navLinks.forEach(link => {
    link.addEventListener("click", event => {
      event.preventDefault();
      navLinks.forEach(item => item.classList.remove("active"));
      link.classList.add("active");

      const target = link.getAttribute("href");

      if (target === "#home") {
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      const section = document.querySelector(target);
      if (section) {
        section.scrollIntoView({ behavior: "smooth", block: "start" });
      } else {
        alert(link.textContent + " page — UI prototype only.");
      }
    });
  });

  document.querySelectorAll(".trailer").forEach(button => {
    button.addEventListener("click", () => {
      alert("Watch Trailer — UI prototype");
    });
  });

  // FIRST LOAD: no animation, first banner is already visible.
  initialLoad();
});


/* Final merchandise product carousel — manual arrows only, no autoplay */
const merchTrack = document.querySelector(".merch-products-track");
const merchPrev = document.querySelector(".merch-prev");
const merchNext = document.querySelector(".merch-next");

let merchCurrent = 0;

function showMerchSlide(index) {
  merchCurrent = (index + 2) % 2;

  if (merchTrack) {
    merchTrack.style.transform =
      `translateX(-${merchCurrent * 50}%)`;
  }
}

if (merchTrack && merchPrev && merchNext) {
  merchPrev.addEventListener("click", () => {
    showMerchSlide(merchCurrent - 1);
  });

  merchNext.addEventListener("click", () => {
    showMerchSlide(merchCurrent + 1);
  });

  showMerchSlide(0);
}


/* Benefits counters — animate once when the section enters the viewport */
document.addEventListener("DOMContentLoaded", () => {
  const counters = document.querySelectorAll(".benefits .counter");
  if (!counters.length) return;

  const animateCounter = (counter) => {
    if (counter.dataset.animated === "true") return;
    counter.dataset.animated = "true";

    const target = Number(counter.dataset.target || 0);
    const suffix = counter.dataset.suffix || "";
    const duration = 10000;
    const start = performance.now();

    function update(now) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const value = Math.floor(target * eased);

      counter.textContent = value.toLocaleString() + (progress >= 1 ? suffix : "");

      if (progress < 1) {
        requestAnimationFrame(update);
      }
    }

    requestAnimationFrame(update);
  };

  const section = document.querySelector(".benefits");

  if ("IntersectionObserver" in window && section) {
    const observer = new IntersectionObserver((entries, obs) => {
      if (entries[0].isIntersecting) {
        counters.forEach(animateCounter);
        obs.disconnect();
      }
    }, { threshold: 0.35 });

    observer.observe(section);
  } else {
    counters.forEach(animateCounter);
  }
});


/* =========================================================
   MERCHANDISE — TWO INDEPENDENT CAROUSELS + MOUSE DRAG
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {
  const merchRows = [...document.querySelectorAll(".merch-carousel-row")];

  merchRows.forEach(row => {
    const viewport = row.querySelector(".products-viewport");
    const track = row.querySelector(".products");
    const prev = row.querySelector(".merch-prev");
    const next = row.querySelector(".merch-next");

    if (!viewport || !track || !prev || !next) return;

    let offset = 0;
    let dragStartX = 0;
    let dragStartOffset = 0;
    let dragging = false;
    let moved = false;

    const getCardCount = () => {
      // Keep exactly five product cards visible on desktop, matching the reference layout.
      if (window.innerWidth <= 600) return 2;
      if (window.innerWidth <= 950) return 3;
      return 5;
    };

    const syncCardWidth = () => {
      const count = getCardCount();
      const styles = getComputedStyle(track);
      const gap = parseFloat(styles.columnGap || styles.gap || "10") || 10;
      const width = Math.max(150, (viewport.clientWidth - gap * (count - 1)) / count);
      track.style.setProperty("--merch-card-width", `${width}px`);
      return width;
    };

    const getBounds = () => {
      syncCardWidth();
      const maxOffset = Math.max(0, track.scrollWidth - viewport.clientWidth);
      return { min: -maxOffset, max: 0 };
    };

    const clamp = value => {
      const bounds = getBounds();
      return Math.max(bounds.min, Math.min(bounds.max, value));
    };

    const render = (animate = false) => {
      track.style.transition = animate
        ? "transform 420ms cubic-bezier(0.22, 1, 0.36, 1)"
        : "none";
      track.style.transform = `translate3d(${offset}px, 0, 0)`;
    };

    const step = () => {
      const first = track.querySelector(".product");
      if (!first) return 220;
      const styles = getComputedStyle(track);
      const gap = parseFloat(styles.columnGap || styles.gap || "16") || 16;
      return first.getBoundingClientRect().width + gap;
    };

    prev.addEventListener("click", event => {
      event.preventDefault();
      offset = clamp(offset + step());
      render(true);
    });

    next.addEventListener("click", event => {
      event.preventDefault();
      offset = clamp(offset - step());
      render(true);
    });

    viewport.addEventListener("pointerdown", event => {
      if (event.button !== 0) return;

      dragging = true;
      moved = false;
      dragStartX = event.clientX;
      dragStartOffset = offset;

      viewport.classList.add("is-dragging");
      viewport.setPointerCapture?.(event.pointerId);
      track.style.transition = "none";
    });

    viewport.addEventListener("pointermove", event => {
      if (!dragging) return;

      const delta = event.clientX - dragStartX;
      if (Math.abs(delta) > 3) moved = true;

      offset = clamp(dragStartOffset + delta);
      render(false);
    });

    const endDrag = event => {
      if (!dragging) return;

      dragging = false;
      viewport.classList.remove("is-dragging");

      try {
        viewport.releasePointerCapture?.(event.pointerId);
      } catch (_) {}

      // Keep the exact mouse-drag position; do not snap automatically.
      offset = clamp(offset);
      render(false);
    };

    viewport.addEventListener("pointerup", endDrag);
    viewport.addEventListener("pointercancel", endDrag);
    viewport.addEventListener("lostpointercapture", () => {
      if (dragging) {
        dragging = false;
        viewport.classList.remove("is-dragging");
        offset = clamp(offset);
        render(false);
      }
    });

    // Prevent accidental image dragging / browser ghost-image behavior.
    viewport.querySelectorAll("img").forEach(img => {
      img.draggable = false;
      img.addEventListener("dragstart", event => event.preventDefault());
    });

    // Keep both rows stable when the viewport changes size.
    window.addEventListener("resize", () => {
      syncCardWidth();
      offset = clamp(offset);
      render(false);
    });

    syncCardWidth();
    render(false);
  });
});


/* =========================================================
   FEATURE PRODUCT — ONE HOUR DISCOUNT COUNTDOWN
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {
  const timer = document.getElementById("discountTimer");
  if (!timer) return;

  const ONE_HOUR = 60 * 60 * 1000;
  const endTime = Date.now() + ONE_HOUR;

  const updateDiscountTimer = () => {
    const remaining = Math.max(0, endTime - Date.now());
    const totalSeconds = Math.floor(remaining / 1000);

    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    timer.textContent =
      `${String(hours).padStart(2, "0")}:` +
      `${String(minutes).padStart(2, "0")}:` +
      `${String(seconds).padStart(2, "0")}`;

    if (remaining > 0) {
      requestAnimationFrame(updateDiscountTimer);
    } else {
      timer.textContent = "00:00:00";
    }
  };

  updateDiscountTimer();
});


/* =========================================================
   MOBILE NAVIGATION — HAMBURGER BEHAVIOR
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {
  const menuButton = document.querySelector(".mobile-menu-toggle");
  const navigation = document.querySelector("#mainNavigation");

  if (!menuButton || !navigation) return;

  const closeMenu = () => {
    navigation.classList.remove("mobile-open");
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.setAttribute("aria-label", "Open navigation menu");
  };

  menuButton.addEventListener("click", event => {
    event.stopPropagation();

    const isOpen = navigation.classList.toggle("mobile-open");
    menuButton.setAttribute("aria-expanded", String(isOpen));
    menuButton.setAttribute(
      "aria-label",
      isOpen ? "Close navigation menu" : "Open navigation menu"
    );
  });

  // Close after selecting a navigation item.
  navigation.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => {
      closeMenu();
    });
  });

  // Close when tapping outside the menu.
  document.addEventListener("click", event => {
    if (
      navigation.classList.contains("mobile-open") &&
      !navigation.contains(event.target) &&
      !menuButton.contains(event.target)
    ) {
      closeMenu();
    }
  });

  // Return to the normal desktop navigation state after resizing.
  window.addEventListener("resize", () => {
    if (window.innerWidth > 768) closeMenu();
  });
});
