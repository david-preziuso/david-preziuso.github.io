// Nav behavior for the site

const navToggle = document.querySelector(".nav-toggle");
const navLinks = document.querySelector(".nav-links");
const yearEl = document.getElementById("year");

// Current year in footer
if (yearEl) {
  yearEl.textContent = new Date().getFullYear().toString();
}

// Mobile navigation
if (navToggle && navLinks) {
  function setMenuOpen(open) {
    navLinks.classList.toggle("open", open);
    navToggle.setAttribute("aria-expanded", String(open));
  }

  navToggle.addEventListener("click", () => setMenuOpen(!navLinks.classList.contains("open")));
  navToggle.closest("nav").addEventListener("keydown", (event) => {
    if (event.key === "Escape" && navLinks.classList.contains("open")) {
      setMenuOpen(false);
      navToggle.focus();
    }
  });

  navLinks.addEventListener("click", (event) => {
    if (event.target instanceof HTMLAnchorElement) {
      setMenuOpen(false);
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
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  });
});

// Command menu (Cmd/Ctrl + K)

(() => {
  const dialog = document.querySelector(".cmdk");
  const trigger = document.querySelector(".cmdk-trigger");
  if (!dialog || !trigger || typeof dialog.showModal !== "function") {
    if (trigger) trigger.hidden = true;
    return;
  }

  const input = dialog.querySelector(".cmdk-input");
  const list = dialog.querySelector(".cmdk-list");
  const empty = dialog.querySelector(".cmdk-empty");
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  const shortcut = trigger.querySelector(".cmdk-shortcut");
  if (shortcut && !isMac) shortcut.textContent = "Ctrl K";
  trigger.setAttribute("aria-keyshortcuts", isMac ? "Meta+K" : "Control+K");

  // Reuse links already on the page so each URL lives in one place
  const pageHref = (selector) => document.querySelector(selector)?.getAttribute("href") || "";
  const mailto = pageHref('a[href^="mailto:"]');
  const emailAddress = mailto.replace(/^mailto:/, "").split("?")[0];
  const resumeHref = pageHref('a[href*="resume.pdf"]');
  const linkedinHref = pageHref('a[href*="linkedin.com"]');

  const items = [
    { group: "Sections", label: "About", hint: "#about", section: "#about" },
    { group: "Sections", label: "Projects", hint: "#projects", section: "#projects" },
    { group: "Sections", label: "Experience", hint: "#experience", section: "#experience" },
    { group: "Sections", label: "Contact", hint: "#contact", section: "#contact" },
    ...Array.from(document.querySelectorAll(".project-card")).flatMap((card) => {
      const title = card.querySelector("h3").textContent.trim();
      return Array.from(card.querySelectorAll(".card-footer a")).map((link) => {
        const code = link.hostname === "github.com";
        const hint = code ? "GitHub" : link.pathname.includes("/case-studies/") ? "Case study" : "Play";
        return {
          group: "Projects",
          label: title + (code ? " code" : " " + hint.toLowerCase()),
          href: link.href,
          external: link.target === "_blank",
          hint,
          keys: card.querySelector(".card-body").textContent,
        };
      });
    }),
    { group: "Links", label: "Resume", hint: "PDF", href: resumeHref, external: true, keys: "cv" },
    { group: "Links", label: "GitHub", hint: "Profile", href: "https://github.com/david-preziuso", external: true },
    { group: "Links", label: "LinkedIn", hint: "Profile", href: linkedinHref, external: true },
    { group: "Links", label: "Email David", hint: "Open mail app", href: mailto, keys: "contact mail" },
    { group: "Links", label: "Copy email address", hint: "Copy", copy: emailAddress, keys: "contact mail clipboard" },
  ].filter((item) => item.section || item.href || item.copy);

  let matches = items;
  let active = 0;

  function render() {
    const q = input.value.trim().toLowerCase();
    matches = items.filter((item) =>
      `${item.group} ${item.label} ${item.hint} ${item.keys || ""}`.toLowerCase().includes(q)
    );
    active = Math.min(active, Math.max(matches.length - 1, 0));
    list.replaceChildren();
    let lastGroup = "";
    matches.forEach((item, i) => {
      if (item.group !== lastGroup) {
        const heading = document.createElement("li");
        heading.className = "cmdk-group";
        heading.setAttribute("role", "presentation");
        heading.textContent = item.group;
        list.append(heading);
        lastGroup = item.group;
      }
      const li = document.createElement("li");
      li.className = "cmdk-item";
      li.id = `cmdk-item-${i}`;
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", String(i === active));
      const label = document.createElement("span");
      label.textContent = item.label;
      const hint = document.createElement("span");
      hint.className = "cmdk-hint";
      hint.textContent = item.hint;
      li.append(label, hint);
      li.addEventListener("mousemove", () => select(i));
      li.addEventListener("click", () => run(item));
      list.append(li);
    });
    empty.hidden = matches.length > 0;
    input.setAttribute("aria-activedescendant", matches.length ? `cmdk-item-${active}` : "");
  }

  function select(i) {
    if (!matches.length) return;
    active = (i + matches.length) % matches.length;
    list.querySelectorAll(".cmdk-item").forEach((el) => {
      el.setAttribute("aria-selected", String(el.id === `cmdk-item-${active}`));
    });
    input.setAttribute("aria-activedescendant", `cmdk-item-${active}`);
    document.getElementById(`cmdk-item-${active}`)?.scrollIntoView({ block: "nearest" });
  }

  function run(item) {
    if (item.copy) {
      const done = () => {
        const hint = document.querySelector(`#cmdk-item-${active} .cmdk-hint`);
        if (hint) hint.textContent = "Copied";
        setTimeout(close, 600);
      };
      if (navigator.clipboard) {
        navigator.clipboard.writeText(item.copy).then(done, () => (window.location.href = mailto));
      } else {
        window.location.href = mailto;
      }
      return;
    }
    close();
    if (item.section) {
      const target = document.querySelector(item.section);
      if (target) {
        window.scrollTo({ top: window.scrollY + target.getBoundingClientRect().top - 72, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
      }
    } else if (item.external) {
      window.open(item.href, "_blank", "noopener");
    } else {
      window.location.href = item.href;
    }
  }

  function open() {
    if (dialog.open) return;
    input.value = "";
    active = 0;
    render();
    dialog.showModal();
    input.focus();
  }

  function close() {
    if (dialog.open) dialog.close();
  }

  trigger.addEventListener("click", open);

  document.addEventListener("keydown", (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      if (document.querySelector(".preview-dialog[open]")) return;
      dialog.open ? close() : open();
    }
  });

  input.addEventListener("input", () => {
    active = 0;
    render();
  });

  input.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      select(active + 1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      select(active - 1);
    } else if (event.key === "Enter" && matches[active]) {
      event.preventDefault();
      run(matches[active]);
    }
  });

  // Close when clicking the backdrop
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) close();
  });

  dialog.addEventListener("close", () => trigger.focus());
})();


// Highlight the nav link for the section currently in view

(() => {
  const links = [...document.querySelectorAll('.nav-links a[href^="#"]')];
  const sections = links
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);
  if (!sections.length) return;

  let ticking = false;

  function update() {
    ticking = false;
    const marker = window.scrollY + window.innerHeight * 0.35;
    const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    let current = sections[0];
    for (const section of sections) {
      if (section.offsetTop <= marker) current = section;
    }
    if (atBottom) current = sections[sections.length - 1];
    links.forEach((link) => {
      if (link.getAttribute("href") === `#${current.id}`) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  window.addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true }
  );
  window.addEventListener("resize", update);
  update();
})();

// Fade each section in as it scrolls into view, with its contents rising in
// one after another (styles.css holds the animations). Content stays visible
// without JS or IntersectionObserver.

(() => {
  if (!("IntersectionObserver" in window)) return;

  const STAGGER_MS = 110;
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.12 }
  );

  const targets = [];
  function reveal(el, delay = 0) {
    el.classList.add("reveal");
    el.style.setProperty("--reveal-delay", `${delay}ms`);
    targets.push(el);
    observer.observe(el);
  }

  // One layer: headers and items animate; sections themselves don't fade
  document.querySelectorAll(".section-header, .site-footer").forEach((el) => reveal(el));
  // Cards and list items follow their section's header, counted per container
  document.querySelectorAll(".projects-grid, .timeline, .contact-block").forEach((parent) =>
    [...parent.children].forEach((el, i) => reveal(el, Math.min(i + 1, 5) * STAGGER_MS))
  );

  // Arriving through a page transition (e.g. back from a case study), skip the
  // reveal: the transition is the animation, and the shared project title has to
  // morph onto a visible card. This fires before the page scrolls to #projects.
  window.addEventListener(
    "pagereveal",
    (event) => {
      if (!event.viewTransition) return;
      observer.disconnect();
      targets.forEach((el) => el.classList.remove("reveal"));
    },
    { once: true }
  );
})();
