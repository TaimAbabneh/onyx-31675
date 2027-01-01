"use strict";

const gallery = document.querySelector(".gallery");
const track = gallery.querySelector(".slides");
const slides = Array.from(track.children);
const thumbs = gallery.querySelector(".thumbs");
const position = document.getElementById("photo-position");
document.getElementById("photo-total").textContent = String(slides.length);
const caption = document.getElementById("photo-caption");
const previous = gallery.querySelector(".previous");
const next = gallery.querySelector(".next");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const photoError = document.getElementById("photo-error");
let photoIndex = 0;
let displayedIndex = 0;
let readyTurn = null;
let turning = null;
const pendingImages = new WeakMap();

// Decode before a frame becomes visible, including after a fast sequence of taps.
function readyImage(image) {
  if (!pendingImages.has(image)) {
    image.loading = "eager";
    const promise = image.decode().catch(error => {
      pendingImages.delete(image);
      throw error;
    });
    pendingImages.set(image, promise);
  }
  return pendingImages.get(image);
}
function warmNeighbors() {
  if (navigator.connection?.saveData) return;
  for (const step of [-1, 1]) {
    const neighbor = slides[(displayedIndex + step + slides.length) % slides.length];
    readyImage(neighbor.firstElementChild).catch(() => {});
  }
}

const thumbnailButtons = slides.map((slide, index) => {
  const original = slide.querySelector("img");
  const button = document.createElement("button");
  button.type = "button";
  button.setAttribute("aria-controls", track.id);
  button.setAttribute("aria-label", "Photo " + (index + 1) + ". " + original.alt);
  const image = new Image();
  image.alt = "";
  image.loading = "lazy";
  image.width = 112;
  image.height = 84;
  image.decoding = "async";
  const src = original.getAttribute("src");
  // Small WebP originals can serve both the thumbnail and the full slide.
  const small = src.endsWith(".jpg") ? "thumbs/" + src.replace(".jpg", ".webp") : src;
  if (small !== src && !navigator.connection?.saveData) {
    // On dense screens, reuse the real slide instead of stretching a 112px thumbnail.
    image.sizes = "(max-width: 840px) 60px, " + (index === 0 ? "155px" : "74px");
    image.srcset = small + " 112w, " + src + " " + original.getAttribute("width") + "w";
  }
  image.src = small;
  button.append(image);
  thumbs.append(button);
  slide.hidden = index !== 0;
  button.tabIndex = index === 0 ? 0 : -1;
  button.addEventListener("click", () => showPhoto(index, index - photoIndex));
  return button;
});
thumbnailButtons[0].setAttribute("aria-current", "true");
gallery.classList.add("ready");
thumbs.hidden = previous.hidden = next.hidden = false;

function selectThumb(index) {
  thumbnailButtons[photoIndex].removeAttribute("aria-current");
  thumbnailButtons[photoIndex].tabIndex = -1;
  photoIndex = index;
  const button = thumbnailButtons[index];
  button.tabIndex = 0;
  button.setAttribute("aria-current", "true");
  const delta = button.getBoundingClientRect().left - thumbs.getBoundingClientRect().left;
  if (thumbs.scrollWidth > thumbs.clientWidth && (delta < 0 || delta + button.offsetWidth > thumbs.clientWidth)) {
    thumbs.scrollBy({left:delta - (thumbs.clientWidth - button.offsetWidth) / 2,
      behavior:reducedMotion.matches ? "instant" : "smooth"});
  }
}

async function showPhoto(index, direction) {
  const target = (index + slides.length) % slides.length;
  selectThumb(target);
  readyTurn = null;
  photoError.hidden = true;
  if (target === displayedIndex) return;
  try {
    await readyImage(slides[target].firstElementChild);
  } catch {
    if (target === photoIndex) {
      selectThumb(displayedIndex);
      photoError.textContent = "This photo could not load. Select it again to retry.";
      photoError.hidden = false;
    }
    return;
  }
  if (target !== photoIndex) return;
  readyTurn = {target, direction};
  presentPhoto();
}
async function presentPhoto() {
  if (turning || !readyTurn) return;
  const {target, direction} = readyTurn;
  readyTurn = null;
  if (target === displayedIndex || target !== photoIndex) return;
  const outgoing = slides[displayedIndex];
  const incoming = slides[target];
  outgoing.setAttribute("aria-hidden", "true");
  incoming.removeAttribute("aria-hidden");
  incoming.hidden = false;
  incoming.classList.add("turning-in");
  displayedIndex = target;
  position.textContent = String(target + 1);
  caption.textContent = incoming.firstElementChild.alt;
  if (!reducedMotion.matches && incoming.animate) {
    const sign = direction < 0 ? -1 : 1;
    turning = incoming.animate([
      {opacity:0, transform:"translateX(" + sign * 9 + "px) rotate(" + sign * .5 + "deg)"},
      {opacity:1, transform:"none"}
    ], {duration:240, easing:"cubic-bezier(.22,.7,.25,1)"});
    await turning.finished.catch(() => {});
    turning = null;
  }
  outgoing.hidden = true;
  incoming.classList.remove("turning-in");
  warmNeighbors();
  presentPhoto();
}
reducedMotion.addEventListener("change", () => {
  if (reducedMotion.matches) turning?.finish();
});
if ("IntersectionObserver" in window) {
  const nearby = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) {
      warmNeighbors();
      nearby.disconnect();
    }
  }, {rootMargin:"250px"});
  nearby.observe(gallery);
} else {
  warmNeighbors();
}
// Shared links use the file name so gallery reordering won't change the photo.
if (location.hash === "#team-photos") {
  const requested = new URLSearchParams(location.search).get("photo");
  const index = slides.findIndex(slide => slide.firstElementChild.getAttribute("src") === requested);
  if (index > 0) showPhoto(index, 1);
}
previous.addEventListener("click", () => showPhoto(photoIndex - 1, -1));
next.addEventListener("click", () => showPhoto(photoIndex + 1, 1));
gallery.addEventListener("keydown", (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  let target;
  switch (event.key) {
    case "ArrowRight": target = photoIndex + 1; break;
    case "ArrowLeft": target = photoIndex - 1; break;
    case "Home": target = 0; break;
    case "End": target = slides.length - 1; break;
    default: return;
  }
  event.preventDefault();
  showPhoto(target, target - photoIndex);
  if (thumbs.contains(event.target)) thumbnailButtons[photoIndex].focus({preventScroll:true});
});
let touchStart;
track.addEventListener("touchstart", (event) => {
  touchStart = event.touches.length === 1 ? event.touches[0] : null;
}, {passive:true});
track.addEventListener("touchcancel", () => { touchStart = null; });
track.addEventListener("touchend", (event) => {
  if (!touchStart || event.touches.length) return;
  const touch = event.changedTouches[0];
  const dx = touch.clientX - touchStart.clientX;
  const dy = touch.clientY - touchStart.clientY;
  touchStart = null;
  if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.4) {
    const direction = dx < 0 ? 1 : -1;
    showPhoto(photoIndex + direction, direction);
  }
}, {passive:true});
