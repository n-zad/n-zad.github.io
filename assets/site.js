// Everything here is an extra: the pages read fine without JavaScript.

// ---------- Light and dark switch (dark is the default) ----------
{
  const root = document.documentElement;
  const button = document.querySelector(".switch");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const apply = (theme) => {
    root.dataset.theme = theme;
    button.setAttribute("aria-checked", theme === "light");
    dispatchEvent(new Event("themechange")); // the map redraws itself
  };
  apply(root.dataset.theme || "dark");
  button.hidden = false;
  button.addEventListener("click", () => {
    const theme = root.dataset.theme === "dark" ? "light" : "dark";
    try { localStorage.setItem("theme", theme); } catch {}
    // Fade the whole page between themes where the browser can; otherwise just switch.
    if (document.startViewTransition && !calm.matches) document.startViewTransition(() => apply(theme));
    else apply(theme);
  });
  // Keep other open tabs in step.
  addEventListener("storage", (e) => { if (e.key === "theme" && e.newValue) apply(e.newValue); });
}

// ---------- Back to top, and a more solid menu bar once the page has moved ----------
{
  const root = document.documentElement;
  const up = document.querySelector(".up");
  const check = () => {
    root.classList.toggle("moved", scrollY > 8);
    root.classList.toggle("far", scrollY > innerHeight * 0.6);
  };
  up.hidden = false;
  up.addEventListener("click", () => {
    scrollTo({ top: 0 }); // smooth unless the visitor prefers less motion (see html in style.css)
    document.querySelector(".nav .home").focus({ preventScroll: true });
  });
  addEventListener("scroll", check, { passive: true });
  check();
}

// ---------- All projects page: filter buttons, also reachable as projects.html#ai ----------
{
  const filters = document.querySelector(".filters");
  if (filters) {
    filters.hidden = false;
    const buttons = [...filters.querySelectorAll("button")];
    const items = [...document.querySelectorAll(".list li")];
    const show = (kind) => {
      if (!buttons.some((b) => b.dataset.kind === kind)) kind = "all";
      for (const b of buttons) b.setAttribute("aria-pressed", b.dataset.kind === kind);
      for (const li of items) li.hidden = kind !== "all" && li.dataset.kind !== kind;
    };
    filters.addEventListener("click", (e) => {
      const kind = e.target.closest("button")?.dataset.kind;
      if (!kind) return;
      history.replaceState(null, "", kind === "all" ? location.pathname : `#${kind}`);
      show(kind);
    });
    addEventListener("hashchange", () => show(location.hash.slice(1)));
    show(location.hash.slice(1));
  }
}
