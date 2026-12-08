(function () {
  "use strict";

  var header = document.getElementById("siteHeader");
  var headerProgress = document.getElementById("headerProgress");
  var menuToggle = document.getElementById("menuToggle");
  var mobileNav = document.getElementById("mobileNav");
  var prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Mobile menu toggle
  if (menuToggle && mobileNav) {
    menuToggle.addEventListener("click", function () {
      var isOpen = !mobileNav.hidden;
      mobileNav.hidden = isOpen;
      menuToggle.setAttribute("aria-expanded", String(!isOpen));
    });

    mobileNav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        mobileNav.hidden = true;
        menuToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  // Adaptive header surface + scroll progress hairline + subtle hero parallax
  var themedSections = Array.prototype.slice.call(document.querySelectorAll("[data-header-theme]"));
  var heroCenter = document.querySelector(".hero-phone-center");
  var heroLeft = document.querySelector(".hero-phone-left");
  var heroRight = document.querySelector(".hero-phone-right");
  var heroSection = document.querySelector(".hero-section");
  var rafPending = false;

  function updateOnScroll() {
    rafPending = false;
    var y = window.scrollY || window.pageYOffset;

    if (header) {
      header.classList.toggle("is-scrolled", y > 24);
      var probeY = y + 72;
      var activeTheme = "dark";
      for (var i = 0; i < themedSections.length; i++) {
        var sec = themedSections[i];
        var top = sec.offsetTop;
        var bottom = top + sec.offsetHeight;
        if (probeY >= top && probeY < bottom) {
          activeTheme = sec.getAttribute("data-header-theme") || "dark";
          break;
        }
      }
      header.classList.toggle("is-light", activeTheme === "light");
    }

    if (headerProgress) {
      var docHeight = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      var progress = Math.min(1, Math.max(0, y / docHeight));
      headerProgress.style.transform = "scaleX(" + progress.toFixed(4) + ")";
    }

    // Subtle GPU-accelerated parallax on the 3 hero phones on desktop
    if (!prefersReducedMotion && heroSection && window.innerWidth > 820) {
      var h = heroSection.offsetHeight || 900;
      if (y <= h) {
        var ratio = y / h;
        if (heroCenter) {
          heroCenter.style.transform = "translate3d(0, " + (-ratio * 24).toFixed(1) + "px, 0)";
        }
        if (heroLeft) {
          heroLeft.style.transform =
            "perspective(1200px) rotateY(8deg) translate3d(" + (-ratio * 14).toFixed(1) + "px, " + (8 + ratio * 18).toFixed(1) + "px, 0)";
        }
        if (heroRight) {
          heroRight.style.transform =
            "perspective(1200px) rotateY(-8deg) translate3d(" + (ratio * 14).toFixed(1) + "px, " + (8 + ratio * 18).toFixed(1) + "px, 0)";
        }
      }
    }
  }

  function scheduleScrollUpdate() {
    if (!rafPending) {
      rafPending = true;
      requestAnimationFrame(updateOnScroll);
    }
  }

  window.addEventListener("scroll", scheduleScrollUpdate, { passive: true });
  window.addEventListener("resize", scheduleScrollUpdate, { passive: true });
  updateOnScroll();

  // Silky segmented tabs with sliding pill indicator & directional cross-fade
  function bindSegmentedTabs(containerId, attrBtn, attrPanel, attrCopy, stageId) {
    var root = document.getElementById(containerId);
    if (!root) return;
    var indicator = root.querySelector(".seg-indicator");
    var buttons = Array.prototype.slice.call(root.querySelectorAll("[" + attrBtn + "]"));
    var panels = Array.prototype.slice.call(document.querySelectorAll("[" + attrPanel + "]"));
    var copies = attrCopy ? Array.prototype.slice.call(document.querySelectorAll("[" + attrCopy + "]")) : [];
    var stage = stageId ? document.getElementById(stageId) : null;
    var activeIndex = 0;

    function moveIndicator(btn, immediate) {
      if (!indicator || !btn) return;
      if (immediate) {
        indicator.style.transition = "none";
      }
      indicator.style.width = btn.offsetWidth + "px";
      indicator.style.transform = "translate3d(" + btn.offsetLeft + "px, 0, 0)";
      indicator.style.opacity = "1";
      if (immediate) {
        indicator.offsetHeight;
        indicator.style.transition = "";
      }
    }

    function setLayerState(list, attr, key, dir) {
      var enterX = (dir >= 0 ? 32 : -32) + "px";
      var leaveX = (dir >= 0 ? -32 : 32) + "px";
      list.forEach(function (el) {
        var isMatch = el.getAttribute(attr) === key;
        var wasActive = el.classList.contains("is-active");
        el.style.setProperty("--enter-x", enterX);
        el.style.setProperty("--leave-x", leaveX);
        el.classList.toggle("is-leaving", !isMatch && wasActive);
        el.classList.toggle("is-active", isMatch);
        el.setAttribute("aria-hidden", String(!isMatch));

        var vid = el.querySelector("video");
        if (vid) {
          if (isMatch) {
            vid.play().catch(function () {});
          } else {
            vid.pause();
          }
        }
      });
    }

    buttons.forEach(function (btn, idx) {
      btn.addEventListener("click", function () {
        if (idx === activeIndex) return;
        var dir = idx > activeIndex ? 1 : -1;
        activeIndex = idx;
        var key = btn.getAttribute(attrBtn);

        buttons.forEach(function (b) {
          var active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-selected", String(active));
        });

        moveIndicator(btn, false);
        setLayerState(panels, attrPanel, key, dir);
        if (copies.length) {
          setLayerState(copies, attrCopy, key, dir);
        }
        if (stage) {
          stage.setAttribute("data-active-style", key);
        }
      });
    });

    requestAnimationFrame(function () {
      moveIndicator(buttons[activeIndex], true);
    });
    window.addEventListener("resize", function () {
      moveIndicator(buttons[activeIndex], true);
    }, { passive: true });
  }

  bindSegmentedTabs("motionTabs", "data-motion", "data-motion-panel", "data-motion-copy", null);
  bindSegmentedTabs("themeTabs", "data-style", "data-style-panel", null, "themeStage");

  // Assign gentle stagger delays to sibling reveal cards inside grid rows
  var staggerContainers = document.querySelectorAll(".lyrics-trio, .bento-tri-row, .tri-stage");
  staggerContainers.forEach(function (container) {
    var items = container.querySelectorAll(".reveal");
    items.forEach(function (item, i) {
      item.style.setProperty("--reveal-delay", i * 85 + "ms");
    });
  });

  // Scroll reveal
  var reveals = Array.prototype.slice.call(document.querySelectorAll(".reveal"));
  if ("IntersectionObserver" in window && !prefersReducedMotion) {
    var revealObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -36px 0px" }
    );
    reveals.forEach(function (el) {
      revealObserver.observe(el);
    });
  } else {
    reveals.forEach(function (el) {
      el.classList.add("is-visible");
    });
  }

  // Auto-update copyright year
  var yearEl = document.getElementById("copyrightYear");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  // Viewport-aware autoplay for muted loop videos
  var videos = Array.prototype.slice.call(document.querySelectorAll("video"));
  if ("IntersectionObserver" in window) {
    var videoObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          var vid = entry.target;
          var inactiveLayer = vid.closest(".stack-layer:not(.is-active)");
          if (entry.isIntersecting && !inactiveLayer) {
            vid.play().catch(function () {});
          } else {
            vid.pause();
          }
        });
      },
      { threshold: 0.2 }
    );
    videos.forEach(function (v) {
      videoObserver.observe(v);
    });
  }
})();
