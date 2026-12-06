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
  [header, document.querySelector("main"), ...destinations, document.querySelector("footer")].forEach(element => layout.observe(element));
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
