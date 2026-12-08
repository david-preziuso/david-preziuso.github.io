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
    { group: "Projects", label: "ProductPilot case study", hint: "Case study", href: "./case-studies/productpilot/", keys: "ai feedback prd" },
    { group: "Projects", label: "FounderCRM case study", hint: "Case study", href: "./case-studies/foundercrm/", keys: "ai crm sales" },
    { group: "Projects", label: "ProductPilot code", hint: "GitHub", href: "https://github.com/david-preziuso/ProductPilot", external: true },
    { group: "Projects", label: "FounderCRM code", hint: "GitHub", href: "https://github.com/david-preziuso/FounderCRM", external: true },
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
        window.scrollTo({ top: window.scrollY + target.getBoundingClientRect().top - 72, behavior: "smooth" });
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
// one after another. Content stays visible without JS or IntersectionObserver.
// With reduced motion, things only fade (styles.css drops the movement).

(() => {
  if (!("IntersectionObserver" in window)) return;

  const STAGGER_MS = 110;
  const sections = document.querySelectorAll("main > section:not(.about), .site-footer");
  const items = [
    ".section-header",
    ".projects-grid > .project-card",
    ".timeline > .timeline-item",
    ".contact-block > *",
  ];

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

  const pending = [];
  function reveal(el, kind, delay) {
    // Hide instantly: without this the browser would animate the hiding itself
    el.style.transition = "none";
    el.classList.add(kind);
    el.style.setProperty("--reveal-delay", `${delay}ms`);
    pending.push(el);
    // Once it has faded in, drop the classes so hover effects work as before
    el.addEventListener("transitionend", function done(event) {
      if (event.target !== el || event.propertyName !== "opacity") return;
      if (!el.classList.contains("is-visible")) return;
      el.classList.remove(kind, "is-visible");
      el.style.removeProperty("--reveal-delay");
      el.removeEventListener("transitionend", done);
    });
  }

  sections.forEach((section) => reveal(section, "reveal-section", 0));
  items.forEach((selector) => {
    document.querySelectorAll(selector).forEach((el) => {
      const siblings = [...el.parentElement.children].filter((c) => c.matches(selector));
      // Headers lead; cards and list items follow in order
      const order = selector === ".section-header" ? 0 : siblings.indexOf(el) + 1;
      reveal(el, "reveal", Math.min(order, 5) * STAGGER_MS);
    });
  });
  void document.body.offsetHeight; // apply the hidden state before turning transitions back on
  pending.forEach((el) => {
    el.style.transition = "";
    observer.observe(el);
  });
})();
