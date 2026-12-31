(() => {
  "use strict";

  const DEFAULT_PANELS = [
    {
      "src": "ep01_01.png",
      "caption": "旁白：一年没怎么出门的李瑞丽，被一张「八十米高空滑索免费体验」的传单拽出了门。"
    },
    {
      "src": "ep01_02.png",
      "caption": "李瑞丽：「八十米……好耶。」"
    },
    {
      "src": "ep01_03.png",
      "caption": "系统：「攻略游戏已绑定。新手关：在灯全部熄灭前离开游戏场。」"
    },
    {
      "src": "ep01_04.png",
      "caption": "李瑞丽：「别、别看我啊！」"
    },
    {
      "src": "ep01_05.png",
      "caption": "规则牌：「一、不要走楼梯。二、出口在最高处。」"
    },
    {
      "src": "ep01_06.png",
      "caption": "李瑞丽：「怕鬼可以……怕高？不存在的！」"
    },
    {
      "src": "ep01_07.png",
      "caption": "（八十米高的塔顶，滑索伸向城市灯光。她腿在发抖，却笑了。）"
    },
    {
      "src": "ep01_08.png",
      "caption": "李瑞丽：「啊——哈哈哈哈！」"
    },
    {
      "src": "ep01_09.png",
      "caption": "系统：「新手关通关。通关记录：1。」"
    },
    {
      "src": "ep01_10.png",
      "caption": "系统：「检测到通关者。神明游戏，已绑定。」"
    },
    {
      "src": "ep01_11.png",
      "caption": "系统：「每月一个副本，共七宗罪。失败将抹消通关记录。记录归零者，死亡。」李瑞丽：「……开什么玩笑。」"
    },
    {
      "src": "ep01_12.png",
      "caption": "系统：「第一月·暴食——极致欢乐。」"
    }
  ];

  const list = document.getElementById("panels");
  const reader = document.getElementById("reader");
  const count = document.getElementById("reader-count");
  const progress = document.querySelector(".progress");
  const progressFill = document.getElementById("progress-fill");
  const backTop = document.getElementById("back-top");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function createPanel(panel, index) {
    const number = index + 1;
    const label = "第" + number + "格";
    const caption = typeof panel.caption === "string" ? panel.caption.trim() : "";

    const item = document.createElement("li");
    item.className = "panel";

    const figure = document.createElement("figure");
    const frame = document.createElement("div");
    frame.className = "panel-frame";
    figure.appendChild(frame);

    const img = document.createElement("img");
    img.loading = "lazy";
    img.decoding = "async";
    img.width = 720;
    img.height = 1280;
    img.alt = caption || label;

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

    img.addEventListener("error", showPlaceholder, { once: true });

    if (caption) {
      const figcaption = document.createElement("figcaption");
      figcaption.className = "panel-caption";
      figcaption.textContent = caption;
      frame.appendChild(img);
      figure.appendChild(figcaption);
    } else {
      frame.appendChild(img);
    }

    item.appendChild(figure);

    try {
      const url = new URL(panel.src, new URL("./comic/ep01/", location.href));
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

  async function loadPanels() {
    try {
      const response = await fetch("./comic/ep01/panels.json", { cache: "no-cache" });
      if (!response.ok) throw new Error("无法读取漫画数据");
      const data = await response.json();
      if (!Array.isArray(data) || !data.every((p) => p && typeof p.src === "string" && p.src.trim())) {
        throw new Error("漫画数据格式不正确");
      }
      render(data);
    } catch {
      render(DEFAULT_PANELS);
    }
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
  loadPanels();
})();
