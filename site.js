"use strict";

const header = document.querySelector(".masthead");
const navLinks = Array.from(header.querySelectorAll('nav a[href^="#"]'));
const destinations = navLinks.map(link => document.getElementById(link.hash.slice(1)));
let activeSection = 0;
let sectionOffsets = [];
let maxScroll = 0;
let queued = false;

function measurePage() {
  const inset = header.offsetHeight;
  sectionOffsets = destinations.map(section => scrollY + section.getBoundingClientRect().top - inset - 28);
  maxScroll = document.documentElement.scrollHeight - innerHeight;
  scheduleScroll();
}
function updateScroll() {
  queued = false;
  const y = Math.max(0, window.scrollY);
  let current = 0;
  for (let i = 1; i < sectionOffsets.length; i++) {
    if (y >= sectionOffsets[i]) current = i;
  }
  if (maxScroll > 0 && y >= maxScroll - 1) current = destinations.length - 1;
  if (current !== activeSection) {
    navLinks[activeSection].removeAttribute("aria-current");
    navLinks[current].setAttribute("aria-current", "location");
    activeSection = current;
  }
}
function scheduleScroll() {
  if (!queued) {
    queued = true;
    requestAnimationFrame(updateScroll);
  }
}
window.addEventListener("scroll", scheduleScroll, {passive:true});
window.addEventListener("resize", measurePage);
window.addEventListener("pageshow", measurePage);
if ("ResizeObserver" in window) {
  const layout = new ResizeObserver(measurePage);
  [header, document.querySelector("main"), ...destinations].forEach(element => layout.observe(element));
}
measurePage();

function openLinkedDetails() {
  const aliases = {"#team":"#members", "#pit-thoughts":"#team-photos"};
  if (aliases[location.hash]) {
    location.replace(aliases[location.hash]);
    return;
  }
  const target = document.getElementById(location.hash.slice(1));
  if (target instanceof HTMLDetailsElement) target.open = true;
}
openLinkedDetails();
window.addEventListener("hashchange", openLinkedDetails);
const dates = new Intl.DateTimeFormat("en-US", {
  timeZone:"America/Chicago", year:"numeric", month:"2-digit", day:"2-digit"
}).formatToParts(new Date());
const datePart = name => dates.find(part => part.type === name).value;
const today = [datePart("year"),datePart("month"),datePart("day")].join("-");
const upcoming = Array.from(document.querySelectorAll(".events time")).find(time => time.dateTime >= today);
if (upcoming) {
  const label = document.createElement("small");
  label.textContent = upcoming.dateTime === today ? "Today" : "Up next";
  const event = upcoming.closest("li");
  event.classList.add("upcoming");
  event.querySelector(".event-copy").append(label);
}

// The grid and the viewer always show the same photo version.
const robotViews = Array.from(document.querySelectorAll(".machine"));
const viewer = document.getElementById("robot-viewer");
const photoArea = viewer.querySelector(".viewer-photo");
const [backView, forwardView] = viewer.querySelectorAll(".viewer-controls button");
const choice = document.querySelector(".robot-heading .photo-choice");
forwardView.before(choice.cloneNode(true));
const modes = document.querySelectorAll(".photo-choice button");
const previews = robotViews.map(button => button.querySelector("img"));
let viewIndex = 0;
let mode = "enhanced";

const versionTabs = Array.from(document.querySelectorAll(".robot-tabs [role=tab]"));
function selectVersion(selected) {
  versionTabs.forEach(tab => {
    const active = tab === selected;
    tab.setAttribute("aria-selected", String(active));
    tab.tabIndex = active ? 0 : -1;
    document.getElementById(tab.getAttribute("aria-controls")).hidden = !active;
  });
  choice.hidden = selected.id !== "robot-v1";
}
function followVersionLink() {
  const id = location.hash === "#robot" ? "robot-v1" : location.hash.slice(1);
  const linked = versionTabs.find(tab => tab.id === id);
  if (linked) selectVersion(linked);
}
versionTabs.forEach((tab, index) => {
  tab.addEventListener("click", () => {
    selectVersion(tab);
    history.replaceState(history.state, "", "#" + tab.id);
  });
  tab.addEventListener("keydown", event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const count = versionTabs.length;
    const next = {
      ArrowLeft: (index + count - 1) % count, ArrowRight: (index + 1) % count,
      Home: 0, End: count - 1
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    versionTabs[next].focus({preventScroll:true});
    versionTabs[next].click();
  });
});
followVersionLink();
window.addEventListener("hashchange", followVersionLink);

function setPhotoMode(nextMode) {
  if (mode === nextMode) return;
  mode = nextMode;
  modes.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.mode === mode)));
  previews.forEach(photo => { photo.src = photo.dataset[mode]; });
  if (viewer.open) displayView(viewIndex);
}

previews.forEach(photo => {
  photo.dataset.enhanced = photo.getAttribute("src");
  // If a preview is unavailable, show the original set with its matching label.
  photo.addEventListener("error", () => setPhotoMode("original"));
});
if (previews.some(photo => photo.complete && !photo.naturalWidth)) setPhotoMode("original");
modes.forEach(button => {
  button.hidden = button.disabled = false;
  button.addEventListener("click", () => setPhotoMode(button.dataset.mode));
});

function displayView(index) {
  viewIndex = (index + robotViews.length) % robotViews.length;
  const view = robotViews[viewIndex];
  const picture = previews[viewIndex].cloneNode();
  picture.loading = "eager";
  viewer.querySelector("#view-name").textContent = "V1 · " + view.querySelector("span").textContent;
  viewer.querySelector(".position").textContent = (viewIndex + 1) + " / " + robotViews.length;
  photoArea.replaceChildren(picture);
  // Keep the small preview visible during the full photo's download. Swiping
  // or switching versions can replace it before that download finishes.
  if (mode === "enhanced") {
    const full = new Image();
    full.alt = picture.alt;
    full.src = picture.dataset.full;
    full.decode().then(() => {
      if (picture.isConnected && viewer.open) picture.replaceWith(full);
    }).catch(() => { /* The preview remains visible offline. */ });
  }
}
robotViews.forEach((button, index) => button.addEventListener("click", () => {
  displayView(index);
  viewer.showModal();
}));
backView.addEventListener("click", () => displayView(viewIndex - 1));
forwardView.addEventListener("click", () => displayView(viewIndex + 1));
viewer.addEventListener("keydown", event => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === "ArrowLeft") displayView(viewIndex - 1);
  if (event.key === "ArrowRight") displayView(viewIndex + 1);
});
viewer.addEventListener("click", event => {
  if (event.target !== viewer) return;
  const box = viewer.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right ||
      event.clientY < box.top || event.clientY > box.bottom) viewer.close();
});
let startTouch;
photoArea.addEventListener("touchstart", event => {
  startTouch = event.touches.length === 1 ? event.touches[0] : null;
}, {passive:true});
photoArea.addEventListener("touchend", event => {
  if (!startTouch) return;
  const dx = event.changedTouches[0].clientX - startTouch.clientX;
  const dy = event.changedTouches[0].clientY - startTouch.clientY;
  startTouch = null;
  if (Math.abs(dx) > 38 && Math.abs(dx) > Math.abs(dy) * 1.5) displayView(viewIndex + (dx < 0 ? 1 : -1));
}, {passive:true});
photoArea.addEventListener("touchcancel", () => { startTouch = null; });
