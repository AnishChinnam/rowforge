(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const ease = "cubic-bezier(.22,.68,.32,1)";
  const running = new WeakMap();
  function enter(el, x = 0, y = 4) {
    if (!el || reduced.matches || document.hidden) return;
    const prev = running.get(el);
    const style = getComputedStyle(el);
    const from =
      prev?.playState === "running"
        ? { translate: style.translate, opacity: style.opacity }
        : { translate: x + "px " + y + "px", opacity: 0.62 };
    prev?.cancel();
    running.set(
      el,
      el.animate([from, { translate: "0px 0px", opacity: 1 }], {
        duration: 180,
        easing: ease,
      }),
    );
  }
  const desktop = matchMedia(
    "(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)",
  );
  document.addEventListener("pointerover", (e) => {
    if (!desktop.matches || e.pointerType !== "mouse") return;
    const btn = e
      .composedPath()
      .find((n) => n.matches?.(".poster .edge a, .actions button"));
    if (
      !btn ||
      btn.contains(e.relatedTarget) ||
      !(
        btn.matches(".poster .edge a") ||
        btn.getRootNode().host?.matches("project-cover")
      )
    )
      return;
    const rect = btn.getBoundingClientRect();
    function move(event) {
      if (!desktop.matches || event.buttons) return reset();
      const dx = event.clientX - rect.left - rect.width / 2,
        dy = event.clientY - rect.top - rect.height / 2;
      const strength = Math.min(0.1, 5.9 / Math.hypot(dx, dy));
      btn.style.translate = dx * strength + "px " + dy * strength + "px";
    }
    function reset() {
      btn.style.removeProperty("translate");
    }
    btn.addEventListener("pointermove", move);
    btn.addEventListener(
      "pointerleave",
      () => {
        reset();
        btn.removeEventListener("pointermove", move);
      },
      { once: true },
    );
  });
  function watchTotal(el) {
    if (!el) return;
    let last = el.textContent.trim(),
      frame;
    el.style.fontVariantNumeric = "tabular-nums";
    const observer = new MutationObserver(() => {
      const value = el.textContent.trim();
      if (last === value) return;
      const before = last;
      last = value;
      const parse = (s) => Number(s.replace(/[,%]/g, ""));
      cancelAnimationFrame(frame);
      if (
        reduced.matches ||
        document.hidden ||
        !/^[\d.,]+%?$/.test(before) ||
        !/^[\d.,]+%?$/.test(value)
      )
        return;
      const a = parse(before),
        b = parse(value);
      if (!Number.isFinite(a + b) || a === b) return;
      const percent = value.endsWith("%"),
        precision = (value.match(/\.(\d+)/)?.[1] || "").length;
      const format = new Intl.NumberFormat("en-US", {
        minimumFractionDigits: precision,
        maximumFractionDigits: precision,
        useGrouping: value.includes(","),
      });
      const start = performance.now();
      function draw(now) {
        const t = reduced.matches
          ? 1
          : Math.min(1, Math.max(0, (now - start) / 220));
        observer.disconnect();
        el.textContent =
          t === 1
            ? value
            : format.format(a + (b - a) * (1 - (1 - t) ** 3)) +
              (percent ? "%" : "");
        observer.observe(el, { childList: true });
        if (t < 1) frame = requestAnimationFrame(draw);
      }
      frame = requestAnimationFrame(draw);
      enter(el, 0, b > a ? 4 : -4);
    });
    observer.observe(el, { childList: true });
  }
  function glide(container, row, key, controls) {
    const list = document.querySelector(container);
    if (!list) return;
    const entries = () =>
      Array.from(list.querySelectorAll(row), (el) => [key(el), el]);
    function filter() {
      if (reduced.matches) return;
      const before = new Map(
        entries().map(([id, el]) => [id, el.getBoundingClientRect().top]),
      );
      queueMicrotask(() =>
        requestAnimationFrame(() => {
          if (reduced.matches) return;
          const moves = entries().map(([id, el]) => [
            el,
            before.has(id)
              ? before.get(id) - el.getBoundingClientRect().top
              : 6,
          ]);
          for (const [el, dy] of moves)
            if (Math.abs(dy) > 0.5) enter(el, 0, dy);
        }),
      );
    }
    document
      .querySelectorAll(controls)
      .forEach((el) =>
        el.addEventListener(
          el.tagName === "SELECT" ? "change" : "input",
          filter,
          true,
        ),
      );
  }
  document.addEventListener(
    "click",
    (e) => {
      const trigger = e.target.closest("[data-inspect],[data-job]");
      if (!trigger || reduced.matches) return;
      const box = trigger.getBoundingClientRect();
      const dialog = document.querySelector("#monitor-dialog,#detail-dialog");
      if (dialog)
        dialog.style.setProperty(
          "--origin",
          Math.round((100 * (box.left + box.width / 2)) / innerWidth) +
            "% " +
            Math.round((100 * (box.top + box.height / 2)) / innerHeight) +
            "%",
        );
    },
    true,
  );

  document
    .querySelectorAll(
      "#jobs-count,#stat-active,#stat-jobs,#stat-accepted,#stat-failed",
    )
    .forEach(watchTotal);
  glide(
    "#jobs-body",
    "tr",
    (el) => el.querySelector("[data-job]")?.dataset.job,
    "#search,#status-filter",
  );

  const result = document.querySelector("#file-tool output");
  if (result) {
    let content = result.textContent;
    new MutationObserver(() => {
      if (content === result.textContent) return;
      content = result.textContent;
      if (content.trim() && !content.startsWith("Generating")) enter(result);
    }).observe(result, { childList: true, subtree: true, characterData: true });
  }
})();
