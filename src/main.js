import "@fontsource/unbounded/cyrillic-500.css";
import "@fontsource/unbounded/cyrillic-700.css";
import "@fontsource/unbounded/latin-500.css";
import "@fontsource/unbounded/latin-700.css";
import "@fontsource/manrope/cyrillic-400.css";
import "@fontsource/manrope/cyrillic-500.css";
import "@fontsource/manrope/cyrillic-600.css";
import "@fontsource/manrope/latin-400.css";
import "@fontsource/manrope/latin-500.css";
import "@fontsource/manrope/latin-600.css";
import "@fontsource/ibm-plex-mono/cyrillic-400.css";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "./styles.css";
import { initForm } from "./form.js";

const header = document.querySelector("#header");
const toggle = document.querySelector(".nav-toggle");
const nav = document.querySelector("#site-nav");

function setNav(open) {
  if (!nav || !toggle) return;
  nav.classList.toggle("is-open", open);
  document.body.classList.toggle("nav-open", open);
  toggle.setAttribute("aria-expanded", open ? "true" : "false");
}

toggle?.addEventListener("click", () => {
  setNav(!nav.classList.contains("is-open"));
});

nav?.addEventListener("click", (event) => {
  if (event.target.closest("a")) setNav(false);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") setNav(false);
});

const onScroll = () => header?.classList.toggle("is-scrolled", window.scrollY > 8);
onScroll();
window.addEventListener("scroll", onScroll, { passive: true });

document.querySelectorAll("[data-year]").forEach((node) => {
  node.textContent = String(new Date().getFullYear());
});

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const reveals = document.querySelectorAll(".reveal");
if (reduce || !("IntersectionObserver" in window)) {
  reveals.forEach((node) => node.classList.add("is-in"));
} else {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.16 },
  );
  reveals.forEach((node) => observer.observe(node));
}

const clock = document.querySelector("#tc");
if (clock && !reduce) {
  const started = performance.now();
  window.setInterval(() => {
    const elapsed = performance.now() - started;
    const total = Math.floor(elapsed / 1000);
    const hh = String(Math.floor(total / 3600)).padStart(2, "0");
    const mm = String(Math.floor((total % 3600) / 60)).padStart(2, "0");
    const ss = String(total % 60).padStart(2, "0");
    const ff = String(Math.floor((elapsed % 1000) / 40) % 25).padStart(2, "0");
    clock.textContent = `${hh}:${mm}:${ss}:${ff}`;
  }, 80);
}

const dock = document.querySelector(".dock");
const lead = document.querySelector("#lead");
const heroCta = document.querySelector(".hero__cta");
if (dock && "IntersectionObserver" in window) {
  const watched = [heroCta, lead].filter(Boolean);
  const seen = new Set();
  const dockObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) seen.add(entry.target);
        else seen.delete(entry.target);
      });
      dock.classList.toggle("is-hidden", seen.size > 0);
    },
    { threshold: 0.2 },
  );
  watched.forEach((node) => dockObserver.observe(node));
}

initForm();
