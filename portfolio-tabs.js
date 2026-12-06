"use strict";

(() => {
  const tabList = document.querySelector(".portfolio-tabs");
  const tabs = [...tabList.querySelectorAll("a")];
  const panels = tabs.map(tab => document.querySelector(tab.hash));
  tabList.setAttribute("role", "tablist");

  function selectTab(index) {
    tabs.forEach((tab, i) => {
      const active = i === index;
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
      panels[i].hidden = !active;
    });
  }

  function selectFromAddress() {
    const index = tabs.findIndex(tab => tab.hash === location.hash);
    selectTab(index < 0 ? 0 : index);
  }

  tabs.forEach((tab, index) => {
    const panel = panels[index];
    tab.id = panel.id + "-tab";
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", panel.id);
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", tab.id);
    panel.tabIndex = 0;
    tab.addEventListener("click", event => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      if (location.hash !== tab.hash) history.pushState(null, "", tab.hash);
      selectTab(index);
    });
    tab.addEventListener("keydown", event => {
      const last = tabs.length - 1;
      const next = { ArrowLeft: (index + last) % tabs.length, ArrowRight: (index + 1) % tabs.length, Home: 0, End: last }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      tabs[next].focus();
      tabs[next].click();
    });
  });
  window.addEventListener("popstate", selectFromAddress);
  window.addEventListener("hashchange", selectFromAddress);
  selectFromAddress();

  const stack = document.querySelector(".member-stack");
  const cards = [...stack.querySelectorAll(".member")];
  const picker = document.querySelector("#member-select");
  const controls = document.querySelector(".member-controls");
  const status = controls.querySelector("[role=status]");
  const count = cards.length;
  if (!count) return;
  const names = cards.map(card => card.querySelector("h3").textContent);
  names.forEach((name, i) => picker.add(new Option(name, String(i))));
  let current = 0;

  function showCard(index) {
    current = (index + count) % count;
    cards.forEach((card, i) => {
      const layer = (i - current + count) % count;
      card.dataset.layer = String(layer);
      card.inert = layer !== 0;
      if (layer !== 0) card.querySelector("details")?.removeAttribute("open");
    });
    picker.value = String(current);
    status.textContent = (current + 1) + " / " + count;
    status.setAttribute("aria-label", names[current] + ", member " + (current + 1) + " of " + count);
  }

  stack.classList.add("stacked");
  showCard(0);
  if (count < 2) return;
  controls.hidden = false;
  picker.parentElement.hidden = false;
  picker.addEventListener("change", () => showCard(Number(picker.value)));
  controls.querySelector("[aria-label='Previous member']").addEventListener("click", () => showCard(current - 1));
  controls.querySelector("[aria-label='Next member']").addEventListener("click", () => showCard(current + 1));
  const deck = stack.parentElement;
  deck.addEventListener("keydown", event => {
    if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    if (stack.contains(document.activeElement)) controls.querySelector("button").focus({preventScroll:true});
    showCard(current + (event.key === "ArrowRight" ? 1 : -1));
  });
  let start;
  stack.addEventListener("touchstart", event => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  }, {passive:true});
  stack.addEventListener("touchcancel", () => { start = null; });
  stack.addEventListener("touchend", event => {
    if (!start || event.touches.length) return;
    const dx = event.changedTouches[0].clientX - start.clientX;
    const dy = event.changedTouches[0].clientY - start.clientY;
    start = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) showCard(current + (dx < 0 ? 1 : -1));
  }, {passive:true});
})();
