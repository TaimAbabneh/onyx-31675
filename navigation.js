"use strict";

(() => {
  const toggle = document.querySelector(".menu-toggle");
  const links = document.getElementById("site-links");
  const phone = matchMedia("(max-width: 840px)");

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
    function followOldLink() {
      const id = location.hash.slice(1);
      const sections = ["members","team","team-photos","pit-thoughts","zain-qadri","about","mission","robot","season","schedule","intake","rookie-season","sponsors","support","contact"];
      if (sections.includes(id)) location.replace("index.html#" + id);
    }
    followOldLink();
    window.addEventListener("hashchange", followOldLink);

    const contents = document.querySelector(".contents");
    const compact = matchMedia("(max-width: 940px)");
    const chapters = Array.from(contents.querySelectorAll("a"));
    const sheets = chapters.map(link => document.getElementById(link.hash.slice(1)));
    function resetContents() {
      contents.open = !compact.matches;
    }
    resetContents();
    compact.addEventListener("change", resetContents);
    document.addEventListener("click", event => {
      if (compact.matches && !contents.querySelector("summary").contains(event.target)) contents.open = false;
    });
    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && compact.matches && contents.open) {
        contents.open = false;
        contents.querySelector("summary").focus();
      }
    });
    let selected;
    let awaitingFrame = false;
    function highlightPage() {
      awaitingFrame = false;
      const readingLine = Math.max(155, innerHeight * .32);
      let index = sheets.filter(sheet => sheet.getBoundingClientRect().top <= readingLine).length - 1;
      if (scrollY + innerHeight >= document.documentElement.scrollHeight - 2) index = sheets.length - 1;
      const current = chapters[Math.max(0, index)];
      if (current === selected) return;
      selected?.removeAttribute("aria-current");
      selected = current;
      selected.setAttribute("aria-current", "location");
      const list = selected.parentElement;
      const delta = selected.getBoundingClientRect().top - list.getBoundingClientRect().top;
      if (delta < 0 || delta + selected.offsetHeight > list.clientHeight) {
        list.scrollTop += delta - (list.clientHeight - selected.offsetHeight) / 2;
      }
    }
    function trackPage() {
      if (awaitingFrame) return;
      awaitingFrame = true;
      requestAnimationFrame(highlightPage);
    }
    window.addEventListener("scroll", trackPage, {passive: true});
    window.addEventListener("resize", trackPage);
    window.addEventListener("pageshow", trackPage);
    trackPage();
  }
})();
