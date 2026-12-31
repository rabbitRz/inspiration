(() => {
  "use strict";

  const list = document.getElementById("panels");
  const reader = document.getElementById("reader");
  const count = document.getElementById("reader-count");
  const progress = document.querySelector(".progress");
  const progressFill = document.getElementById("progress-fill");
  const backTop = document.getElementById("back-top");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function getCaptions(panel) {
    const value = Array.isArray(panel.captions) ? panel.captions : [panel.caption];
    return value.flatMap((line) => {
      if (typeof line === "string") return line.split(/\r?\n/);
      if (line && typeof line.text === "string") return [line.speaker ? line.speaker + "：" + line.text : line.text];
      return [];
    }).map((line) => line.trim()).filter(Boolean);
  }

  function createPanel(panel, index) {
    const number = index + 1;
    const label = "第" + number + "格";
    const lines = getCaptions(panel);
    const caption = lines.join("\n");

    const item = document.createElement("li");
    item.className = "panel";
    item.id = "panel-" + number;
    item.tabIndex = -1;

    const figure = document.createElement("figure");
    const frame = document.createElement("div");
    frame.className = "panel-frame";
    const picture = document.createElement("picture");
    figure.appendChild(frame);
    frame.appendChild(picture);

    const img = document.createElement("img");
    img.loading = "lazy";
    img.decoding = "async";
    img.width = 720;
    img.height = 1280;
    img.alt = panel.alt || label;

    function showPlaceholder() {
      if (frame.classList.contains("is-missing")) return;
      frame.classList.add("is-missing");
      img.hidden = true;

      const placeholder = document.createElement("div");
      placeholder.className = "placeholder";
      placeholder.setAttribute("role", "img");
      placeholder.setAttribute("aria-label", label + " · 绘制中" + (caption ? "：" + caption : ""));

      const inner = document.createElement("div");
      inner.className = "placeholder-inner";
      inner.setAttribute("aria-hidden", "true");

      const emblem = document.createElement("span");
      emblem.className = "placeholder-number";
      emblem.textContent = String(number).padStart(2, "0");

      const text = document.createElement("span");
      text.className = "placeholder-text";
      text.textContent = label + " · 绘制中";

      inner.append(emblem, text);
      placeholder.appendChild(inner);
      frame.appendChild(placeholder);
    }

    if (lines.length) {
      const figcaption = document.createElement("figcaption");
      figcaption.className = "panel-caption";
      for (const line of lines) {
        const row = document.createElement("span");
        row.className = "caption-line";
        const match = line.match(/^([^：:]{1,12})([：:])(.*)$/);
        if (match) {
          const speaker = document.createElement("strong");
          speaker.className = "caption-speaker";
          speaker.textContent = match[1] + match[2];
          row.append(speaker, document.createTextNode(match[3]));
        } else {
          row.textContent = line;
        }
        figcaption.appendChild(row);
      }
      figure.appendChild(figcaption);
    }

    item.appendChild(figure);

    try {
      const url = new URL(panel.src, new URL("./comic/ep01/", location.href));
      let source = null;
      if (/\.png$/i.test(panel.src)) {
        const webp = new URL(url.href);
        webp.pathname = webp.pathname.replace(/\.png$/i, ".webp");
        source = document.createElement("source");
        source.type = "image/webp";
        source.srcset = webp.href;
        picture.appendChild(source);
      }

      img.addEventListener("error", () => {
        // 浏览器不会在 WebP 加载失败时自动切换到 PNG，因此手动回退。
        if (source && img.currentSrc === source.srcset) {
          source.remove();
          source = null;
          img.src = url.href;
          return;
        }
        showPlaceholder();
      });

      picture.appendChild(img);
      img.src = url.href;
    } catch {
      showPlaceholder();
    }
    return item;
  }

  function render(panels) {
    const fragment = document.createDocumentFragment();
    panels.forEach((panel, index) => fragment.appendChild(createPanel(panel, index)));
    list.replaceChildren(fragment);
    count.textContent = panels.length ? "共 " + panels.length + " 格 · 向下滑动，继续阅读" : "本集暂无画面";
    updateScroll();
  }

  const skipToFirst = document.getElementById("skip-to-first");
  if (skipToFirst) {
    skipToFirst.addEventListener("click", (event) => {
      const first = document.getElementById("panel-1");
      if (!first) return;
      event.preventDefault();
      const video = document.querySelector(".episode-video video");
      if (video && !video.paused) video.pause();
      first.focus({ preventScroll: true });
      first.scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth", block: "start" });
    });
  }

  let lastScrollY = 0;
  let scrollingDown = false;
  function updateScroll() {
    const rect = reader.getBoundingClientRect();
    const viewport = window.innerHeight;
    const distance = rect.height - viewport;
    let value = 0;
    if (distance > 0) {
      value = Math.min(1, Math.max(0, -rect.top / distance));
    } else if (rect.bottom <= viewport) {
      value = 1;
    }
    const percent = Math.round(value * 100);
    progressFill.style.transform = "scaleX(" + value + ")";
    if (progress.getAttribute("aria-valuenow") !== String(percent)) {
      progress.setAttribute("aria-valuenow", String(percent));
    }
    const y = window.scrollY;
    const delta = y - lastScrollY;
    backTop.hidden = y < 500;
    if (Math.abs(delta) >= 8) {
      scrollingDown = delta > 0;
      lastScrollY = y;
    }
    let captionBehind = false;
    if (window.innerWidth <= 719 && !backTop.hidden) {
      const buttonTop = window.innerHeight - 72;
      const buttonLeft = window.innerWidth - 76;
      captionBehind = Array.from(list.querySelectorAll(".panel-caption")).some((caption) => {
        const r = caption.getBoundingClientRect();
        return r.bottom > buttonTop && r.top < window.innerHeight && r.right > buttonLeft;
      });
    }
    backTop.classList.toggle("is-tucked", (scrollingDown || captionBehind) && !backTop.matches(":focus-visible"));

  }

  let ticking = false;
  function scheduleUpdate() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(() => {
      ticking = false;
      updateScroll();
    });
  }

  backTop.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: reducedMotion.matches ? "auto" : "smooth" });
    const title = document.querySelector("h1");
    title.setAttribute("tabindex", "-1");
    title.focus({ preventScroll: true });
  });

  window.addEventListener("scroll", scheduleUpdate, { passive: true });
  window.addEventListener("resize", scheduleUpdate);
  if ("ResizeObserver" in window) new ResizeObserver(scheduleUpdate).observe(reader);

  updateScroll();
  render(Array.isArray(window.EP01_PANELS) ? window.EP01_PANELS : []);
  if (/^#panel-\d+$/.test(location.hash)) {
    const target = document.getElementById(location.hash.slice(1));
    if (target) target.scrollIntoView({ behavior: "auto", block: "start" });
  }
})();
