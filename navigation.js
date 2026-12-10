"use strict";

(() => {
  const toggle = document.querySelector(".menu-toggle");
  const links = document.getElementById("site-links");
  const phone = matchMedia("(max-width: 640px)");

  function closeMenu() {
    toggle.setAttribute("aria-expanded", "false");
  }

  toggle.hidden = false;
  document.querySelector(".masthead").classList.add("has-menu");
  toggle.addEventListener("click", () => {
    toggle.setAttribute("aria-expanded", String(toggle.getAttribute("aria-expanded") !== "true"));
  });
  document.addEventListener("click", event => {
    if (!toggle.contains(event.target)) closeMenu();
  });
  document.addEventListener("focusin", event => {
    if (!links.contains(event.target) && !toggle.contains(event.target)) closeMenu();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
      closeMenu();
      toggle.focus();
    }
  });
  phone.addEventListener("change", closeMenu);
  window.addEventListener("pageshow", closeMenu);
  if (document.body.classList.contains("portfolio-page")) {
    function followOldAboutLink() {
      if (location.hash === "#about") location.replace("index.html#about");
    }
    followOldAboutLink();
    window.addEventListener("hashchange", followOldAboutLink);
  }
})();
