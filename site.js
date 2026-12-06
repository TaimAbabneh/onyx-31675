"use strict";

const home = document.getElementById("home");
const frames = Array.from(home.querySelectorAll(".story-frames img"));
const markers = Array.from(home.querySelectorAll(".story-progress i"));
const storyCaption = document.getElementById("story-caption");
const header = document.querySelector(".masthead");
const navLinks = Array.from(header.querySelectorAll('nav a[href^="#"]'));
const destinations = navLinks.map(link => document.getElementById(link.hash.slice(1)));
home.classList.add("story-enabled");
let wantedFrame = 0;
let shownFrame = 0;
let activeSection = 0;
let sectionOffsets = [];
let storyStart = 0;
let storyLength = 1;
let maxScroll = 0;
let queued = false;

function measurePage() {
  const inset = header.offsetHeight;
  sectionOffsets = destinations.map(section => scrollY + section.getBoundingClientRect().top - inset - 28);
  const homeTop = scrollY + home.getBoundingClientRect().top;
  const mobile = matchMedia("(max-width:580px)").matches;
  const photoStart = mobile ? scrollY + home.querySelector(".story-frames").getBoundingClientRect().top - innerHeight * .65 : 0;
  storyStart = Math.max(homeTop - inset, photoStart);
  storyLength = Math.max(160, home.offsetHeight * .48);
  maxScroll = document.documentElement.scrollHeight - innerHeight;
  scheduleScroll();
}
async function changeFrame(index) {
  wantedFrame = index;
  try { await frames[index].decode(); } catch { return; }
  if (wantedFrame !== index || shownFrame === index) return;
  shownFrame = index;
  storyCaption.textContent = frames[index].dataset.caption;
  // Lower layers remain opaque while the incoming image fades over them.
  frames.forEach((frame, i) => {
    frame.classList.toggle("revealed", i <= index);
    frame.setAttribute("aria-hidden", String(i !== index));
    markers[i].classList.toggle("active", i === index);
  });
}
function updateScroll() {
  queued = false;
  const y = Math.max(0, window.scrollY);
  const progress = (y - storyStart) / storyLength;
  // Separate forward and reverse boundaries so tiny scroll reversals do not flicker.
  const threshold = wantedFrame === 0 ? .44 : .37;
  const selected = progress >= threshold ? 1 : 0;
  if (selected !== wantedFrame) changeFrame(selected);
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
  [header,...destinations,document.querySelector("footer")].forEach(element => layout.observe(element));
}
measurePage();

function openLinkedDetails() {
  if (["#team-photos", "#pit-thoughts"].includes(location.hash)) {
    location.replace("portfolio.html#team-photos");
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
