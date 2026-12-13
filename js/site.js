/* Run in the head so a saved colour choice takes effect before first paint. */
(() => {
  const root = document.documentElement;
  const kk = root.lang === "kk";
  const system = matchMedia("(prefers-color-scheme: dark)");
  const key = "sabitbek-theme";
  const modes = ["light", "system", "dark"];
  let choice;
  let controls;

  function apply(value) {
    choice = modes.includes(value) ? value : "system";
    const dark = choice === "system" ? system.matches : choice === "dark";
    root.dataset.theme = dark ? "dark" : "light";
    document.querySelector('meta[name="theme-color"]').content = dark ? "#0e1728" : "#ffffff";
    controls?.querySelectorAll("button").forEach(button => {
      button.setAttribute("aria-pressed", button.dataset.mode === choice);
    });
    document.dispatchEvent(new Event("themechange"));
  }

  function restore() {
    try { apply(localStorage.getItem(key)); }
    catch { apply("system"); }
  }

  restore();
  system.addEventListener("change", () => { if (choice === "system") apply(choice); });
  window.addEventListener("storage", event => { if (!event.key || event.key === key) restore(); });
  window.addEventListener("pageshow", event => { if (event.persisted) restore(); });

  // Keep the address out of the initial DOM and the crawler-facing files.
  // Obfuscation reduces bulk harvesting on a static site, but isn't access control.
  function showContact(event) {
    if (!event.isTrusted) return;
    const mailbox = atob("c2FiaXRiZWsuYm9seXM=");
    const domain = atob("dWdlbnQuYmU=");
    const dialog = document.createElement("dialog");
    dialog.className = "contact-dialog";
    dialog.setAttribute("aria-labelledby", "contact-title");
    dialog.innerHTML = `
      <form method="dialog">
        <h2 id="contact-title">${kk ? "Байланыс" : "Contact"}</h2>
        <button class="contact-close" aria-label="${kk ? "Жабу" : "Close"}" autofocus>
          <svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M5 5l14 14M5 19 19 5"/></svg>
        </button>
      </form>
      <p>${kk ? "Гент университеті" : "Ghent University"}</p>
      <p class="contact-parts" dir="ltr">${mailbox} <span>[at]</span> ${domain}</p>
      <div class="contact-actions">
        <button type="button" class="button primary">${kk ? "Хат жазу" : "Write email"}</button>
        <button type="button" class="button" aria-live="polite">${kk ? "Көшіру" : "Copy address"}</button>
      </div>`;
    const [write, copy] = dialog.querySelectorAll(".contact-actions button");
    write.addEventListener("click", e => {
      if (e.isTrusted) window.location.href = "mailto:" + mailbox + "@" + domain;
    });
    copy.addEventListener("click", async e => {
      if (!e.isTrusted) return;
      try {
        await navigator.clipboard.writeText(mailbox + "@" + domain);
        copy.textContent = kk ? "Көшірілді" : "Copied";
      } catch {
        copy.textContent = kk ? "Қолмен көшіріңіз" : "Copy manually";
      }
    });
    dialog.addEventListener("click", e => {
      if (e.target === dialog) {
        const r = dialog.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
      }
    });
    dialog.addEventListener("close", () => dialog.remove(), {once: true});
    document.body.append(dialog);
    dialog.showModal();
  }
  window.addEventListener("pagehide", () => document.querySelector(".contact-dialog[open]")?.close());

  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll("[data-contact]").forEach(button => button.addEventListener("click", showContact));
    const header = document.querySelector(".topbar");
    const nav = document.getElementById("site-nav");
    const icon = shape => '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">' + shape + '</svg>';
    const labels = kk ? ["Ашық", "Жүйе баптауы", "Қараңғы"] : ["Light", "System", "Dark"];
    const shapes = [
      '<circle cx="12" cy="12" r="4.25"/><path d="M12 1.5v2M12 20.5v2M1.5 12h2M20.5 12h2M4.6 4.6 6 6M18 18l1.4 1.4M4.6 19.4 6 18M18 6l1.4-1.4"/>',
      '<rect x="2" y="3.5" width="20" height="14" rx="2"/><path d="M12 18v3m-4 0h8"/>',
      '<path d="M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z"/>'
    ];
    controls = document.createElement("div");
    controls.className = "themes";
    controls.setAttribute("role", "group");
    controls.setAttribute("aria-label", kk ? "Түс режимі" : "Colour scheme");
    modes.forEach((mode, index) => {
      const button = document.createElement("button");
      button.title = labels[index];
      button.setAttribute("aria-label", labels[index]);
      button.setAttribute("aria-pressed", mode === choice);
      button.dataset.mode = mode;
      button.innerHTML = icon(shapes[index]);
      button.addEventListener("click", () => {
        apply(mode);
        try { localStorage.setItem(key, mode); } catch { /* Session-only when storage is disabled. */ }
      });
      controls.append(button);
    });
    const compact = matchMedia("(max-width: 37rem)");
    function placeControls() {
      (compact.matches ? nav : header.querySelector(".topbar-inner")).append(controls);
    }
    placeControls();
    compact.addEventListener("change", placeControls);

    const menu = document.createElement("button");
    menu.className = "menu-toggle";
    menu.setAttribute("aria-controls", nav.id);
    menu.setAttribute("aria-label", kk ? "Мәзір" : "Menu");
    menu.setAttribute("aria-expanded", "false");
    menu.innerHTML = icon('<path d="M3 6h18M3 12h18M3 18h18"/>') + icon('<path d="m5 5 14 14m0-14L5 19"/>');
    nav.before(menu);
    function toggle(open) {
      menu.setAttribute("aria-expanded", open);
      header.classList.toggle("open", open);
    }
    menu.addEventListener("click", () => toggle(!header.classList.contains("open")));
    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && header.classList.contains("open")) {
        toggle(false);
        menu.focus();
      }
    });
    document.addEventListener("click", event => {
      if (!header.contains(event.target) || event.target.closest("a")) toggle(false);
    });
    header.addEventListener("focusout", event => {
      if (event.relatedTarget && !header.contains(event.relatedTarget)) toggle(false);
    });
    matchMedia("(max-width: 62rem)").addEventListener("change", () => toggle(false));

    // Keep the table of contents in sync when reading a long CV or paper list.
    const links = Array.from(document.querySelectorAll(".contents a"));
    if (links.length) {
      const headings = links.map(link => document.querySelector(link.hash));
      let current;
      function markSection() {
        const top = header.offsetHeight + 40;
        const bottom = window.scrollY + window.innerHeight >= root.scrollHeight - 2;
        let next;
        headings.forEach((heading, i) => {
          if (heading && (bottom || heading.getBoundingClientRect().top <= top)) next = links[i];
        });
        if (next === current) return;
        current?.removeAttribute("aria-current");
        next?.setAttribute("aria-current", "location");
        current = next;
      }
      markSection();
      window.addEventListener("scroll", markSection, { passive: true });
      window.addEventListener("resize", markSection);
    }
  });
})();
