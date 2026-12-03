/* Shared navigation and business-email display. */

(function () {
  const PLACEHOLDER_DOMAINS = new Set([
    "example.com",
    "example.org",
    "example.net",
    "example.co.uk",
    "email.com",
    "domain.com",
    "yourdomain.com",
    "yourdomain.co.uk"
  ]);

  function publishableEmail(value) {
    if (typeof value !== "string") return "";
    const email = value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return "";
    const domain = email.split("@")[1].toLowerCase();
    if (PLACEHOLDER_DOMAINS.has(domain)) return "";
    if (/placeholder|changeme|your-email|replace-me|todo/i.test(email)) return "";
    return email;
  }

  function applyBusinessEmail() {
    const configured = window.TS && TS.site ? TS.site.email : "";
    const email = publishableEmail(configured);
    const nodes = document.querySelectorAll("[data-business-email]");
    Array.prototype.forEach.call(nodes, function (node) {
      node.replaceChildren();
      if (!email) {
        node.textContent = "Email address to be confirmed";
        return;
      }
      const link = document.createElement("a");
      link.href = "mailto:" + email;
      link.textContent = email;
      node.appendChild(link);
    });
    const pending = document.querySelectorAll("[data-email-pending]");
    Array.prototype.forEach.call(pending, function (node) {
      node.hidden = Boolean(email);
    });
  }

  function setupNav() {
    const toggle = document.querySelector(".nav-toggle");
    const nav = document.getElementById("site-nav");
    if (!toggle || !nav) return;
    const label = toggle.querySelector(".nav-toggle-label");

    function setOpen(open) {
      nav.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      if (label) label.textContent = open ? "Close menu" : "Menu";
    }

    toggle.addEventListener("click", function () {
      setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        setOpen(false);
        toggle.focus();
      }
    });

    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) setOpen(false);
    });
  }

  function setupHeaderScroll() {
    const header = document.querySelector(".site-header");
    if (!header) return;

    function onScroll() {
      header.classList.toggle("is-scrolled", window.scrollY > 8);
    }

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  function setupBackToTop() {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "back-to-top";
    button.textContent = "Back to top";
    button.hidden = true;
    document.body.appendChild(button);

    function onScroll() {
      button.hidden = window.scrollY < 480;
    }

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    button.addEventListener("click", function () {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
      const main = document.getElementById("main");
      if (main) main.focus();
    });
  }

  function setupPractice() {
    const root = document.querySelector("[data-practice]");
    if (!root) return;
    const tabs = Array.prototype.slice.call(root.querySelectorAll('[role="tab"]'));
    const panels = Array.prototype.slice.call(root.querySelectorAll('[role="tabpanel"]'));
    if (!tabs.length || tabs.length !== panels.length) return;

    function select(index) {
      tabs.forEach(function (tab, i) {
        const on = i === index;
        tab.setAttribute("aria-selected", on ? "true" : "false");
        tab.tabIndex = on ? 0 : -1;
        panels[i].hidden = !on;
        if (on) tab.scrollIntoView({ inline: "nearest", block: "nearest" });
      });
    }

    tabs.forEach(function (tab, index) {
      tab.addEventListener("click", function () {
        select(index);
      });
      tab.addEventListener("keydown", function (event) {
        let next = null;
        if (event.key === "ArrowDown" || event.key === "ArrowRight") next = (index + 1) % tabs.length;
        if (event.key === "ArrowUp" || event.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
        if (event.key === "Home") next = 0;
        if (event.key === "End") next = tabs.length - 1;
        if (next === null) return;
        event.preventDefault();
        select(next);
        tabs[next].focus();
      });
    });
  }

  function setupReveal() {
    const nodes = document.querySelectorAll(".card, .step, .faq-item, .section-head, .practice, .hero-panel");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.documentElement.classList.add("js");
    if (reduce || !("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.16, rootMargin: "0px 0px -6% 0px" });

    Array.prototype.forEach.call(nodes, function (node, index) {
      node.classList.add("reveal");
      node.style.transitionDelay = (index % 4) * 70 + "ms";
      observer.observe(node);
    });
  }

  function init() {
    setupNav();
    applyBusinessEmail();
    setupHeaderScroll();
    setupBackToTop();
    setupPractice();
    setupReveal();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
