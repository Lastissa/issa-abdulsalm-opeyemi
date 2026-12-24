/* Site interactions: theme, navigation, toasts, JSON forms, and HTMX glue. */
(function () {
  "use strict";
  var root = document.documentElement;
  var toastTitles = {
    success: "Success",
    error: "Error Occured",
    warning: "Heads up",
    info: "Note",
    debug: "Debug",
  };

  function safeStorageGet(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (error) {
      return null;
    }
  }

  function safeStorageSet(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (error) {
      /* Storage can be disabled; the toggle still works for this page. */
      console.log("Unable to save %s to localStorage:", key, error);
    }
  }

  function systemTheme() {
    return window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }

  function syncThemeColor(theme) {
    var color = theme === "dark" ? "#111318" : "#f8f7f5";
    document.querySelectorAll('meta[name="theme-color"]').forEach(function (meta) {
      meta.setAttribute("content", color);
    });
  }

  function syncThemeButton(theme) {
    document.querySelectorAll("[data-theme-toggle]").forEach(function (button) {
      var isDark = theme === "dark";
      button.setAttribute("aria-pressed", isDark ? "true" : "false");
      button.setAttribute(
        "aria-label",
        isDark ? "Switch to light theme" : "Switch to dark theme"
      );
    });
  }

  function normalizeStatus(status) {
    var value = String(status || "info").toLowerCase();
    if (value === "danger") {
      return "error";
    }
    return toastTitles[value] ? value : "info";
  }

  window.showToast = function (status, detail, title) {
    if (!detail) {
      return;
    }
    window.dispatchEvent(
      new CustomEvent("toast", {
        detail: {
          status: normalizeStatus(status),
          detail: String(detail),
          title: title || "",
        },
      })
    );
  };

  var toastRegion = document.getElementById("toast-region");

  function renderToast(payload) {
    if (!payload || !payload.detail || !toastRegion) {
      return;
    }

    var status = normalizeStatus(payload.status);
    var toast = document.createElement("div");
    toast.className = "toast toast-" + status;
    toast.setAttribute("role", "status");

    var mark = document.createElement("span");
    mark.className = "toast-mark";
    mark.setAttribute("aria-hidden", "true");

    var copy = document.createElement("div");
    copy.className = "toast-copy";

    var titleElement = document.createElement("strong");
    titleElement.className = "toast-title";
    titleElement.textContent = payload.title || toastTitles[status];

    var detailElement = document.createElement("p");
    detailElement.className = "toast-detail";
    detailElement.textContent = String(payload.detail);
    copy.append(titleElement, detailElement);

    var closeButton = document.createElement("button");
    closeButton.className = "toast-close";
    closeButton.type = "button";
    closeButton.setAttribute("aria-label", "Dismiss notification");
    closeButton.textContent = "×";

    var progress = document.createElement("span");
    progress.className = "toast-progress";
    progress.setAttribute("aria-hidden", "true");

    toast.append(mark, copy, closeButton, progress);
    toastRegion.appendChild(toast);

    var timer = null;
    function dismiss() {
      if (timer !== null) {
        window.clearTimeout(timer);
        timer = null;
      }
      toast.remove();
    }
    function scheduleDismiss(delay) {
      if (timer === null) {
        timer = window.setTimeout(dismiss, delay);
      }
    }

    toast.addEventListener("mouseenter", function () {
      if (timer !== null) {
        window.clearTimeout(timer);
        timer = null;
      }
    });
    toast.addEventListener("mouseleave", function () {
      scheduleDismiss(3200);
    });
    toast.addEventListener("focusin", function () {
      if (timer !== null) {
        window.clearTimeout(timer);
        timer = null;
      }
    });
    toast.addEventListener("focusout", function () {
      scheduleDismiss(3200);
    });
    closeButton.addEventListener("click", dismiss);
    scheduleDismiss(5600);
  }

  window.addEventListener("toast", function (event) {
    renderToast(event.detail);
  });

  var toastSource = document.querySelector("[data-toast-source]");
  if (toastSource) {
    toastSource
      .querySelectorAll("[data-toast-status]")
      .forEach(function (message) {
        window.showToast(
          message.getAttribute("data-toast-status"),
          message.getAttribute("data-toast-detail")
        );
      });
    toastSource.remove();
  }

  /* ---------- Theme ---------- */

  var currentTheme = root.getAttribute("data-theme") || systemTheme();
  syncThemeButton(currentTheme);
  syncThemeColor(currentTheme);

  var themeTransitionTimer = null;
  function applyTheme(theme) {
    root.classList.add("theme-transitioning");
    window.getComputedStyle(root).getPropertyValue("--bg");
    root.setAttribute("data-theme", theme);
    syncThemeButton(theme);
    syncThemeColor(theme);
    if (themeTransitionTimer !== null) {
      window.clearTimeout(themeTransitionTimer);
    }
    themeTransitionTimer = window.setTimeout(function () {
      root.classList.remove("theme-transitioning");
      themeTransitionTimer = null;
    }, 230);
  }

  document.addEventListener("click", function (event) {
    var toggle = event.target.closest("[data-theme-toggle]");
    if (!toggle) {
      return;
    }
    var next =
      (root.getAttribute("data-theme") || systemTheme()) === "dark"
        ? "light"
        : "dark";
    applyTheme(next);
    safeStorageSet("theme", next);
  });

  if (window.matchMedia) {
    var media = window.matchMedia("(prefers-color-scheme: dark)");
    var onSystemChange = function (event) {
      if (safeStorageGet("theme")) {
        return;
      }
      var next = event.matches ? "dark" : "light";
      applyTheme(next);
    };
    if (media.addEventListener) {
      media.addEventListener("change", onSystemChange);
    } else if (media.addListener) {
      media.addListener(onSystemChange);
    }
  }

  /* ---------- Mobile navigation ---------- */

  var navToggle = document.querySelector("[data-nav-toggle]");
  var primaryNav = document.getElementById("primary-nav");
  if (navToggle && primaryNav) {
    var closeNav = function () {
      primaryNav.classList.remove("is-open");
      navToggle.setAttribute("aria-expanded", "false");
      navToggle.setAttribute("aria-label", "Open menu");
      document.body.classList.remove("nav-open");
    };

    navToggle.addEventListener("click", function () {
      var isOpen = primaryNav.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
      navToggle.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
      document.body.classList.toggle("nav-open", isOpen);
    });

    primaryNav.addEventListener("click", function (event) {
      if (event.target.closest("a") || event.target === primaryNav) {
        closeNav();
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && primaryNav.classList.contains("is-open")) {
        closeNav();
        navToggle.focus();
      }
    });

    document.addEventListener("click", function (event) {
      if (
        primaryNav.classList.contains("is-open") &&
        !primaryNav.contains(event.target) &&
        !navToggle.contains(event.target)
      ) {
        closeNav();
      }
    });
  }

  /* ---------- Latest project slideshow ---------- */

  document.querySelectorAll("[data-project-slider]").forEach(function (slider) {
    var slides = Array.prototype.slice.call(
      slider.querySelectorAll("[data-project-slide]")
    );
    var dots = Array.prototype.slice.call(
      slider.querySelectorAll("[data-project-dot]")
    );
    if (!slides.length) {
      return;
    }

    var index = 0;
    var timer = null;
    var reducedMotion = window.matchMedia
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;

    function showSlide(nextIndex) {
      index = (nextIndex + slides.length) % slides.length;
      slides.forEach(function (slide, slideIndex) {
        slide.classList.toggle("is-active", slideIndex === index);
      });
      dots.forEach(function (dot, dotIndex) {
        var active = dotIndex === index;
        dot.classList.toggle("is-active", active);
        dot.setAttribute("aria-selected", active ? "true" : "false");
      });
    }

    function stopTimer() {
      if (timer !== null) {
        window.clearTimeout(timer);
        timer = null;
      }
    }

    function schedule() {
      stopTimer();
      if (
        slides.length < 2 ||
        document.hidden ||
        slider.matches(":hover") ||
        slider.contains(document.activeElement) ||
        (reducedMotion && reducedMotion.matches)
      ) {
        return;
      }
      timer = window.setTimeout(function () {
        showSlide(index + 1);
        schedule();
      }, 5000);
    }

    dots.forEach(function (dot) {
      dot.addEventListener("click", function () {
        showSlide(parseInt(dot.getAttribute("data-project-dot"), 10));
        schedule();
      });
    });
    slider.addEventListener("mouseenter", stopTimer);
    slider.addEventListener("mouseleave", schedule);
    slider.addEventListener("focusin", stopTimer);
    slider.addEventListener("focusout", function (event) {
      if (!slider.contains(event.relatedTarget)) {
        schedule();
      }
    });
    slider.addEventListener("keydown", function (event) {
      if (event.key === "ArrowLeft") {
        showSlide(index - 1);
        schedule();
      } else if (event.key === "ArrowRight") {
        showSlide(index + 1);
        schedule();
      }
    });
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        stopTimer();
      } else {
        schedule();
      }
    });
    showSlide(0);
    schedule();
  });

  /* ---------- Homepage social carousel ---------- */

  var socialCarousel = document.querySelector("[data-social-carousel]");
  if (socialCarousel) {
    var socialTrack = socialCarousel.querySelector(".blueprint-social-track");
    var socialItems = Array.prototype.slice.call(
      socialCarousel.querySelectorAll(".blueprint-social-item")
    );
    var socialIndex = socialItems.findIndex(function (item) {
      return item.classList.contains("is-active");
    });
    var socialTimer = null;
    var reducedMotion = window.matchMedia
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;

    function arrangeSocialItems(animate) {
      if (!socialTrack || !socialItems.length) {
        return;
      }
      var middle = Math.floor(socialItems.length / 2);
      var firstIndex = (socialIndex - middle + socialItems.length) % socialItems.length;
      var orderedItems = [];
      var oldPositions = new Map();
      socialItems.forEach(function (item) {
        if (animate) {
          oldPositions.set(item, item.getBoundingClientRect().left);
        }
      });

      for (var offset = 0; offset < socialItems.length; offset += 1) {
        orderedItems.push(socialItems[(firstIndex + offset) % socialItems.length]);
      }
      orderedItems.forEach(function (item) {
        item.style.transition = "none";
        item.style.transform = "";
        socialTrack.appendChild(item);
        item.classList.toggle("is-active", item === socialItems[socialIndex]);
      });

      if (!animate) {
        return;
      }
      orderedItems.forEach(function (item) {
        var delta = oldPositions.get(item) - item.getBoundingClientRect().left;
        if (delta) {
          item.style.transform = "translateX(" + delta + "px)";
        }
      });
      socialTrack.getBoundingClientRect();
      window.requestAnimationFrame(function () {
        orderedItems.forEach(function (item) {
          item.style.transition = "";
          item.style.transform = "";
        });
      });
    }

    function pauseSocialCarousel() {
      if (socialTimer !== null) {
        window.clearTimeout(socialTimer);
        socialTimer = null;
      }
    }

    function shouldPauseSocialCarousel() {
      return (
        (reducedMotion && reducedMotion.matches) ||
        document.hidden ||
        socialCarousel.matches(":hover") ||
        socialCarousel.contains(document.activeElement)
      );
    }

    function scheduleSocialCarousel() {
      pauseSocialCarousel();
      if (socialItems.length < 2 || shouldPauseSocialCarousel()) {
        return;
      }
      socialTimer = window.setTimeout(advanceSocialCarousel, 1500);
    }

    function setActiveSocialItem(index) {
      socialIndex = index;
      arrangeSocialItems(true);
    }

    function advanceSocialCarousel() {
      setActiveSocialItem((socialIndex + 1) % socialItems.length);
      scheduleSocialCarousel();
    }

    socialCarousel.addEventListener("mouseenter", pauseSocialCarousel);
    socialCarousel.addEventListener("mouseleave", scheduleSocialCarousel);
    socialCarousel.addEventListener("focusin", function (event) {
      var focusedItem = event.target.closest(".blueprint-social-item");
      var focusedIndex = socialItems.indexOf(focusedItem);
      pauseSocialCarousel();
      if (focusedIndex !== -1 && focusedIndex !== socialIndex) {
        setActiveSocialItem(focusedIndex);
      }
    });
    socialCarousel.addEventListener("focusout", function (event) {
      if (!socialCarousel.contains(event.relatedTarget)) {
        scheduleSocialCarousel();
      }
    });
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        pauseSocialCarousel();
      } else {
        scheduleSocialCarousel();
      }
    });
    arrangeSocialItems(false);
    scheduleSocialCarousel();
  }

  /* ---------- Dashboard sidebar ---------- */

  var adminToggle = document.querySelector("[data-admin-toggle]");
  var adminSidebar = document.querySelector("[data-admin-sidebar]");
  if (adminToggle && adminSidebar) {
    adminToggle.addEventListener("click", function () {
      var isOpen = adminSidebar.classList.toggle("is-open");
      adminToggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
    });
    adminSidebar.addEventListener("click", function (event) {
      if (event.target.tagName === "A") {
        adminSidebar.classList.remove("is-open");
        adminToggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* ---------- Delegated interactions (also work after HTMX swaps) ---------- */

  document.addEventListener("click", function (event) {
    var imageButton = event.target.closest("[data-toggle-image]");
    if (imageButton) {
      var imageTarget = document.getElementById(
        imageButton.getAttribute("data-toggle-image")
      );
      if (imageTarget) {
        var isVisible = imageTarget.classList.toggle("is-visible");
        imageButton.setAttribute(
          "aria-expanded",
          isVisible ? "true" : "false"
        );
        if (isVisible) {
          var input = imageTarget.querySelector("input");
          if (input) {
            input.focus();
          }
        }
      }
      return;
    }

    var fullscreenButton = event.target.closest("[data-fullscreen]");
    if (fullscreenButton) {
      var frameTarget = document.getElementById(fullscreenButton.getAttribute("data-fullscreen"));
      if (frameTarget) {
        var frame = frameTarget.closest(".browser-frame") || frameTarget;
        if (frame.requestFullscreen) {
          frame.requestFullscreen();
        }
      }
      return;
    }

    var copyButton = event.target.closest("[data-copy-link]");
    if (copyButton) {
      var url = copyButton.getAttribute("data-copy-link") || window.location.href;
      var original =
        copyButton.getAttribute("data-label") || copyButton.textContent.trim();
      var done = function () {
        copyButton.textContent = "Copied";
        window.setTimeout(function () {
          copyButton.textContent = original;
        }, 1600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(done).catch(function () {
          window.prompt("Copy this link:", url);
        });
      } else {
        window.prompt("Copy this link:", url);
      }
      return;
    }

    var dismissButton = event.target.closest("[data-dismiss]");
    if (dismissButton) {
      var message = dismissButton.closest(".message");
      if (message) {
        message.remove();
      }
    }
  });

  document.addEventListener(
    "error",
    function (event) {
      var image = event.target;
      if (image && image.matches && image.matches("img[data-hide-on-error]")) {
        var wrapper = image.closest(".post-media");
        if (wrapper) {
          wrapper.remove();
        }
      }
    },
    true
  );

  document.addEventListener("input", function (event) {
    var field = event.target;
    if (field.matches && field.matches("[data-autogrow]")) {
      field.style.height = "auto";
      field.style.height = Math.min(field.scrollHeight, 320) + "px";
    }

    if (field.matches && field.matches("[data-counter]")) {
      var limit = parseInt(field.getAttribute("data-counter"), 10);
      var counter =
        document.getElementById(
          field.getAttribute("data-counter-target") || ""
        ) || field.parentElement.querySelector("[data-counter-output]");
      if (counter && limit) {
        var remaining = limit - field.value.length;
        counter.textContent = remaining + " left";
        counter.classList.toggle("is-near-limit", remaining < 200);
      }
    }
  });

  document.addEventListener("submit", function (event) {
    var form = event.target;
    if (!form.matches || !form.matches("form[data-confirm]")) {
      return;
    }
    var text = form.getAttribute("data-confirm") || "Are you sure?";
    if (!window.confirm(text)) {
      event.preventDefault();
    }
  });

  function initAutogrow() {
    document.querySelectorAll("[data-autogrow]").forEach(function (field) {
      field.style.height = "auto";
      field.style.height = Math.min(field.scrollHeight, 320) + "px";
    });
  }

  function initCounters() {
    document.querySelectorAll("[data-counter]").forEach(function (field) {
      var limit = parseInt(field.getAttribute("data-counter"), 10);
      var counter =
        document.getElementById(
          field.getAttribute("data-counter-target") || ""
        ) || field.parentElement.querySelector("[data-counter-output]");
      if (!counter || !limit) {
        return;
      }
      var remaining = limit - field.value.length;
      counter.textContent = remaining + " left";
      counter.classList.toggle("is-near-limit", remaining < 200);
    });
  }

  initAutogrow();
  initCounters();

  /* Close open <details> menus when clicking elsewhere. */
  document.addEventListener("click", function (event) {
    document.querySelectorAll("details.post-menu[open]").forEach(function (menu) {
      if (!menu.contains(event.target)) {
        menu.removeAttribute("open");
      }
    });
  });

  /* ---------- Async forms ---------- */

  function clearAsyncFieldErrors(form) {
    form.querySelectorAll(".async-field-error").forEach(function (error) {
      error.remove();
    });
    form.querySelectorAll('[aria-invalid="true"]').forEach(function (field) {
      field.removeAttribute("aria-invalid");
    });
  }

  function showAsyncFieldErrors(form, errors) {
    if (!errors) {
      return;
    }
    Object.keys(errors).forEach(function (name) {
      var field = form.elements.namedItem(name);
      if (field && !field.tagName && field.length) {
        field = field[0];
      }
      if (!field || !field.tagName) {
        return;
      }

      var messages = (errors[name] || []).map(function (error) {
        return typeof error === "string" ? error : error.message;
      }).filter(Boolean);
      if (!messages.length) {
        return;
      }

      var errorElement = document.createElement("div");
      errorElement.className = "async-field-error field-error";
      errorElement.setAttribute("role", "alert");
      errorElement.textContent = messages.join(" ");
      field.setAttribute("aria-invalid", "true");
      var fieldContainer = field.closest(".form-field, .field") || field.parentElement;
      fieldContainer.appendChild(errorElement);
    });
  }

  async function submitAsyncForm(form) {
    if (form.dataset.submitting === "true") {
      return;
    }
    form.dataset.submitting = "true";
    clearAsyncFieldErrors(form);

    var button = form.querySelector('button[type="submit"]');
    var navigating = false;
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    if (button) {
      button.disabled = true;
      button.setAttribute("aria-busy", "true");
    }

    try {
      var csrfField = form.querySelector("[name=csrfmiddlewaretoken]");
      var response = await fetch(form.action || window.location.href, {
        method: "POST",
        body: new FormData(form),
        headers: {
          "X-Requested-With": "XMLHttpRequest",
          Accept: "application/json",
          "X-CSRFToken": csrfField ? csrfField.value : "",
        },
        credentials: "same-origin",
      });
      var data = await response.json().catch(function () {
        return {
          status: "error",
          detail: "The server returned an unexpected response.",
        };
      });

      if (response.ok && data.status === "ok") {
        window.showToast("success", data.detail || "Done.");
        var redirect = data.redirect || form.getAttribute("data-redirect");
        if (redirect) {
          navigating = true;
          window.location.assign(redirect);
        }
        return;
      }

      showAsyncFieldErrors(form, data.errors);
      window.showToast(
        "error",
        data.detail || "The request could not be completed."
      );
    } catch (error) {
      window.showToast(
        "error",
        "Network error. Check your connection and try again."
      );
    } finally {
      if (!navigating) {
        delete form.dataset.submitting;
        if (button) {
          button.disabled = false;
          button.removeAttribute("aria-busy");
        }
      }
    }
  }

  document.addEventListener("submit", function (event) {
    var form = event.target;
    if (
      !form.matches ||
      !form.matches("form") ||
      form.method.toUpperCase() !== "POST" ||
      form.hasAttribute("hx-post") ||
      event.defaultPrevented
    ) {
      return;
    }
    event.preventDefault();
    submitAsyncForm(form);
  });

  /* ---------- HTMX glue ---------- */

  document.body.addEventListener("htmx:beforeRequest", function (event) {
    var element = event.detail.elt;
    if (!element || !element.getAttribute || !element.getAttribute("hx-post")) {
      return;
    }
    var button = element.querySelector('button[type="submit"]');
    if (button) {
      button.disabled = true;
      button.setAttribute("aria-busy", "true");
    }
  });

  document.body.addEventListener("htmx:afterRequest", function (event) {
    var element = event.detail.elt;
    if (!element || !element.querySelector) {
      return;
    }
    var button = element.querySelector('button[type="submit"]');
    if (button) {
      button.disabled = false;
      button.removeAttribute("aria-busy");
    }
  });

  document.body.addEventListener("htmx:afterSwap", function () {
    initAutogrow();
    initCounters();
  });

  document.body.addEventListener("htmx:responseError", function () {
    window.showToast("error", "The request failed. Please try again.");
  });

  document.body.addEventListener("htmx:sendError", function () {
    window.showToast("error", "Network error. Check your connection.");
  });
})();
