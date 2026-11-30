// Simple theme + nav behavior for the site

const body = document.body;
const themeToggle = document.querySelector(".theme-toggle");
const navToggle = document.querySelector(".nav-toggle");
const navLinks = document.querySelector(".nav-links");
const yearEl = document.getElementById("year");

// Current year in footer
if (yearEl) {
  yearEl.textContent = new Date().getFullYear().toString();
}

// Restore theme from localStorage
const THEME_KEY = "david-preziuso-theme";
const savedTheme = window.localStorage.getItem(THEME_KEY);

if (savedTheme === "light") {
  body.classList.add("light");
}

function toggleTheme() {
  const isLight = body.classList.toggle("light");
  window.localStorage.setItem(THEME_KEY, isLight ? "light" : "dark");
}

if (themeToggle) {
  themeToggle.addEventListener("click", toggleTheme);
}

// Mobile navigation
if (navToggle && navLinks) {
  navToggle.addEventListener("click", () => {
    navLinks.classList.toggle("open");
  });

  navLinks.addEventListener("click", (event) => {
    if (event.target instanceof HTMLAnchorElement) {
      navLinks.classList.remove("open");
    }
  });
}

// Smooth scroll offset for fixed header
document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
  anchor.addEventListener("click", (event) => {
    const href = anchor.getAttribute("href");
    if (!href || href === "#") return;

    const target = document.querySelector(href);
    if (!target) return;

    event.preventDefault();

    const rect = target.getBoundingClientRect();
    const offset = window.scrollY + rect.top - 72; // nav height

    window.scrollTo({
      top: offset,
      behavior: "smooth",
    });
  });
});

