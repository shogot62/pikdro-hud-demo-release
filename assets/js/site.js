// web/assets/js/site.js
(() => {
  "use strict";

  const root = document.documentElement;
  const header = document.getElementById("site-header");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ==================== 1. RELEASE METADATA BINDING ==================== */
  function renderReleaseMeta(meta) {
    if (!meta || typeof meta !== "object") return;

    const tag = String(meta.tag || "");
    const versionName = String(meta.versionName || tag.replace(/^v/, ""));
    const versionCode = meta.versionCode ? String(meta.versionCode) : "";
    const apkSizeLabel = String(meta.apkSizeLabel || "");
    const apkUrl = String(meta.apkUrl || "");
    const releaseUrl = String(meta.releaseUrl || "");

    const setText = (selector, value) => {
      if (!value) return;
      for (const el of document.querySelectorAll(selector)) {
        el.textContent = value;
      }
    };

    setText("[data-release-tag]", tag);
    setText("[data-release-version-code]", versionCode ? `(versionCode ${versionCode})` : "");
    setText(
      "[data-release-meta-line]",
      [tag, versionCode ? `build ${versionCode}` : "", apkSizeLabel].filter(Boolean).join(" • ")
    );
    setText("[data-release-final-meta]", [tag, "Android 11以降"].filter(Boolean).join(" • "));
    setText("[data-release-apk-size]", apkSizeLabel);
    setText("[data-release-apk-size-paren]", apkSizeLabel ? `(${apkSizeLabel})` : "");
    setText("[data-release-phone-meta]", [tag, "Android 11+"].filter(Boolean).join(" • "));
    setText("[data-release-phone-pkg]", ["net.pikdro.hud.demo", tag].filter(Boolean).join(" • "));
    setText("[data-release-app-version]", versionName ? `バージョン v${versionName}` : "");

    if (releaseUrl) {
      for (const link of document.querySelectorAll("[data-release-link]")) {
        link.href = releaseUrl;
      }
    }
    if (apkUrl) {
      for (const link of document.querySelectorAll("[data-release-apk-link]")) {
        link.href = apkUrl;
      }
    }

    const changelogList = document.getElementById("changelog-list");
    if (changelogList && Array.isArray(meta.changelog) && meta.changelog.length > 0) {
      const frag = document.createDocumentFragment();
      meta.changelog.forEach((entry, index) => {
        const li = document.createElement("li");
        li.className = index === 0 ? "glass-surface is-latest" : "glass-surface";

        const head = document.createElement("div");
        head.className = "cl-head";

        const tagSpan = document.createElement("span");
        tagSpan.className = "cl-tag";
        tagSpan.textContent = String(entry.tag || "");
        head.appendChild(tagSpan);

        if (entry.date) {
          const timeEl = document.createElement("time");
          timeEl.dateTime = String(entry.date);
          timeEl.textContent = String(entry.date);
          head.appendChild(timeEl);
        }

        if (index === 0) {
          const badge = document.createElement("span");
          badge.className = "cl-badge";
          badge.textContent = "Latest";
          head.appendChild(badge);
        }

        const desc = document.createElement("p");
        desc.textContent = String(entry.summary || "");

        li.appendChild(head);
        li.appendChild(desc);
        frag.appendChild(li);
      });
      changelogList.replaceChildren(frag);
    }

    const olderList = document.getElementById("older-releases-list");
    const olderAccordion = document.getElementById("older-releases-accordion");
    if (olderList && Array.isArray(meta.olderReleases)) {
      if (meta.olderReleases.length === 0) {
        if (olderAccordion) olderAccordion.hidden = true;
      } else {
        if (olderAccordion) olderAccordion.hidden = false;
        const frag = document.createDocumentFragment();
        for (const item of meta.olderReleases) {
          const li = document.createElement("li");
          const strong = document.createElement("strong");
          strong.textContent = `${item.tag || ""} (${item.date || ""}): `;
          li.appendChild(strong);
          li.appendChild(document.createTextNode(String(item.summary || "")));
          frag.appendChild(li);
        }
        olderList.replaceChildren(frag);
      }
    }
  }

  if (window.__PIKDRO_RELEASE_META__) {
    renderReleaseMeta(window.__PIKDRO_RELEASE_META__);
  }

  if (window.location.protocol !== "file:" && typeof window.fetch === "function") {
    window
      .fetch("./assets/data/release-meta.json", { cache: "no-cache" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json) renderReleaseMeta(json);
      })
      .catch(() => {
        /* fallback to preloaded release-meta.js */
      });
  }

  /* ==================== 2. SCROLL HEADER, PROGRESS & PARALLAX ==================== */
  const supportsScrollTimeline = CSS.supports && CSS.supports("animation-timeline", "scroll()");
  const supportsViewTimeline =
    CSS.supports && CSS.supports("(animation-timeline: view()) and (animation-range: entry)");

  const bgParallaxNodes = [...document.querySelectorAll("[data-bg-parallax]")];
  const fgParallaxNodes = [...document.querySelectorAll(".parallax-layer[data-parallax]")];
  const activeFgSet = new Set();

  if (!supportsViewTimeline && !reducedMotion.matches && "IntersectionObserver" in window) {
    for (const node of fgParallaxNodes) {
      node.classList.add("js-parallax-active");
    }
    const pxObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            activeFgSet.add(entry.target);
          } else {
            activeFgSet.delete(entry.target);
          }
        }
      },
      { threshold: 0, rootMargin: "120px 0px" }
    );
    for (const node of fgParallaxNodes) {
      pxObserver.observe(node);
    }
  }

  let scrollRaf = 0;

  function updateScrollEffects() {
    scrollRaf = 0;
    const y = window.scrollY;
    const vh = Math.max(1, window.innerHeight);
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
    const pageProgress = Math.min(1, Math.max(0, y / maxScroll));

    header?.classList.toggle("is-scrolled", y > 24);

    if (!supportsScrollTimeline && !reducedMotion.matches) {
      root.style.setProperty("--scroll-progress", pageProgress.toFixed(4));

      for (const orb of bgParallaxNodes) {
        const factor = Number(orb.dataset.bgParallax || 0);
        const shift = pageProgress * factor * 1400;
        orb.style.setProperty("--bg-px-y", `${shift.toFixed(1)}px`);
      }
    }

    if (!supportsViewTimeline && !reducedMotion.matches) {
      const mobileScale = window.innerWidth <= 820 ? 0.45 : 1;
      const targets = activeFgSet.size ? activeFgSet : fgParallaxNodes;
      for (const layer of targets) {
        const rect = layer.getBoundingClientRect();
        const centerOffset = (rect.top + rect.height * 0.5 - vh * 0.5) / vh;
        const clamped = Math.max(-1, Math.min(1, centerOffset));
        const depth = Number(layer.dataset.parallax || 0);
        const shiftY = clamped * depth * -240 * mobileScale;
        layer.style.setProperty("--js-px-y", `${shiftY.toFixed(1)}px`);
      }
    }
  }

  window.addEventListener(
    "scroll",
    () => {
      if (!scrollRaf) {
        scrollRaf = window.requestAnimationFrame(updateScrollEffects);
      }
    },
    { passive: true }
  );
  updateScrollEffects();

  /* Pointer-driven micro parallax on desktop showcases */
  const pointerLayers = [...document.querySelectorAll("[data-pointer-depth]")];
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  if (pointerLayers.length && finePointer.matches && !reducedMotion.matches) {
    let ptrRaf = 0;
    let nx = 0;
    let ny = 0;

    function applyPointerParallax() {
      ptrRaf = 0;
      for (const el of pointerLayers) {
        const depth = Number(el.dataset.pointerDepth || 10);
        el.style.setProperty("--ptr-x", `${(nx * depth).toFixed(2)}px`);
        el.style.setProperty("--ptr-y", `${(ny * depth * 0.7).toFixed(2)}px`);
      }
    }

    window.addEventListener(
      "pointermove",
      (event) => {
        nx = (event.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
        ny = (event.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
        if (!ptrRaf) {
          ptrRaf = window.requestAnimationFrame(applyPointerParallax);
        }
      },
      { passive: true }
    );
  }

  /* ==================== 3. SCROLL ENTRY REVEAL FALLBACK ==================== */
  if (!supportsViewTimeline && !reducedMotion.matches && "IntersectionObserver" in window) {
    const revealItems = [...document.querySelectorAll(".reveal-item")];
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.remove("is-reveal-pending");
            entry.target.classList.add("is-revealed");
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.1, rootMargin: "0px 0px -24px 0px" }
    );

    const thresholdY = window.innerHeight * 0.92;
    for (const item of revealItems) {
      if (item.getBoundingClientRect().top > thresholdY) {
        item.classList.add("is-reveal-pending");
        observer.observe(item);
      }
    }
  }

  /* ==================== 4. HERO LIVE HUD SIMULATOR ==================== */
  const HUD_PRESETS = {
    high: {
      evalState: "high",
      offerPrice: "¥680",
      offerMeta: "18分 (2.4 km)",
      kmRate: "¥283",
      minRate: "¥37.78",
      hourRate: "¥2,267",
      pace: "3.3件/時",
      fuel: "0.03L",
      calories: "161kcal",
      summary: "km:¥283 | 分:¥37.78 | 時:¥2,267",
    },
    standard: {
      evalState: "standard",
      offerPrice: "¥500",
      offerMeta: "20分 (5.0 km)",
      kmRate: "¥100",
      minRate: "¥25.00",
      hourRate: "¥1,500",
      pace: "3.0件/時",
      fuel: "0.07L",
      calories: "179kcal",
      summary: "km:¥100 | 分:¥25.00 | 時:¥1,500",
    },
    low: {
      evalState: "low",
      offerPrice: "¥340",
      offerMeta: "20分 (5.0 km)",
      kmRate: "¥68",
      minRate: "¥17.00",
      hourRate: "¥1,020",
      pace: "3.0件/時",
      fuel: "0.07L",
      calories: "179kcal",
      summary: "km:¥68 | 分:¥17.00 | 時:¥1,020",
    },
  };

  const heroHudCard = document.getElementById("hero-hud-card");
  const heroDriverStage = document.getElementById("hero-driver-stage");
  const presetButtons = [...document.querySelectorAll("[data-preset]")];
  const simCollapseBtn = document.getElementById("sim-collapse-btn");
  const simVehicleBtn = document.getElementById("sim-vehicle-btn");
  const hudCardToggle = document.getElementById("hud-card-toggle");
  const hudCardToggleIcon = document.getElementById("hud-card-toggle-icon");

  const hudDom = {
    summary: document.getElementById("hud-summary-line"),
    mainVal: document.getElementById("hud-main-value"),
    sub1: document.getElementById("hud-sub1-value"),
    sub2: document.getElementById("hud-sub2-value"),
    pace: document.getElementById("hud-pace-value"),
    energyLabel: document.getElementById("hud-energy-label"),
    energyVal: document.getElementById("hud-energy-value"),
    offerPrice: document.getElementById("sim-offer-price"),
    offerMeta: document.getElementById("sim-offer-meta"),
  };

  let simState = {
    preset: "high",
    collapsed: false,
    vehicle: "car",
  };

  function renderHeroHud() {
    if (!heroHudCard || !heroDriverStage) return;
    const data = HUD_PRESETS[simState.preset] || HUD_PRESETS.high;
    heroHudCard.dataset.eval = data.evalState;
    heroDriverStage.dataset.eval = data.evalState;
    heroHudCard.dataset.collapsed = String(simState.collapsed);

    if (hudDom.summary) hudDom.summary.textContent = data.summary;
    if (hudDom.mainVal) hudDom.mainVal.textContent = data.kmRate;
    if (hudDom.sub1) hudDom.sub1.textContent = data.minRate;
    if (hudDom.sub2) hudDom.sub2.textContent = data.hourRate;
    if (hudDom.pace) hudDom.pace.textContent = data.pace;
    if (hudDom.offerPrice) hudDom.offerPrice.textContent = data.offerPrice;
    if (hudDom.offerMeta) hudDom.offerMeta.textContent = data.offerMeta;

    if (simState.vehicle === "car") {
      if (hudDom.energyLabel) hudDom.energyLabel.textContent = "消費燃料：";
      if (hudDom.energyVal) hudDom.energyVal.textContent = data.fuel;
      if (simVehicleBtn) simVehicleBtn.textContent = "車/バイク";
    } else {
      if (hudDom.energyLabel) hudDom.energyLabel.textContent = "カロリー：";
      if (hudDom.energyVal) hudDom.energyVal.textContent = data.calories;
      if (simVehicleBtn) simVehicleBtn.textContent = "クロスバイク";
    }

    if (simCollapseBtn) {
      simCollapseBtn.textContent = simState.collapsed ? "展開" : "折り畳み";
      simCollapseBtn.classList.toggle("is-active", simState.collapsed);
      simCollapseBtn.setAttribute("aria-expanded", String(!simState.collapsed));
    }

    if (hudCardToggleIcon) {
      hudCardToggleIcon.src = simState.collapsed
        ? "./assets/app/ui/ic-expand-more.svg"
        : "./assets/app/ui/ic-expand-less.svg";
    }

    for (const btn of presetButtons) {
      btn.classList.toggle("is-active", btn.dataset.preset === simState.preset);
    }
  }

  for (const btn of presetButtons) {
    btn.addEventListener("click", () => {
      simState.preset = btn.dataset.preset || "high";
      renderHeroHud();
    });
  }

  function toggleSimCollapse() {
    simState.collapsed = !simState.collapsed;
    renderHeroHud();
  }

  simCollapseBtn?.addEventListener("click", toggleSimCollapse);
  hudCardToggle?.addEventListener("click", toggleSimCollapse);
  simVehicleBtn?.addEventListener("click", () => {
    simState.vehicle = simState.vehicle === "car" ? "bike" : "car";
    simVehicleBtn.classList.toggle("is-active", simState.vehicle === "bike");
    renderHeroHud();
  });

  renderHeroHud();

  /* ==================== 5. PHONE 6-STEP INSTALL GUIDE ==================== */
  const GUIDE_FRAMES = [
    {
      step: 1,
      phase: "a",
      duration: 2400,
      tapAt: 750,
      hotspot: '[data-hotspot="step1-dl"]',
      title: "APKダウンロードを開始",
      desc: "ページのダウンロードボタンをタップし、PikDro-HUD-demo.apk の取得を開始します。",
    },
    {
      step: 2,
      phase: "a",
      duration: 2700,
      tapAt: 950,
      hotspot: '[data-hotspot="step2-continue"]',
      title: "Chrome警告を回避して続行",
      desc: "「有害なファイルの可能性があります」ダイアログで「ダウンロードを続行」をタップします。",
    },
    {
      step: 3,
      phase: "a",
      duration: 2800,
      tapAt: 900,
      hotspot: '[data-hotspot="step3-open"]',
      title: "ダウンロード完了から起動",
      desc: "完了通知バーの「開く」をタップします（初回のみChromeの不明なアプリ許可をONにして戻ります）。",
    },
    {
      step: 4,
      phase: "a",
      duration: 2400,
      tapAt: 950,
      hotspot: ".pp-details-toggle",
      title: "Play プロテクト：まず「詳細 ∨」をタップ",
      desc: "「有害なアプリをブロックしました」では目立つ「OK」を押さず、中央の「詳細 ∨」をタップして展開します。",
    },
    {
      step: 4,
      phase: "b",
      duration: 3000,
      tapAt: 1150,
      hotspot: ".pp-install-anyway",
      title: "Play プロテクト：「インストールする」をタップ",
      desc: "詳細が展開されたら、下部に表示された「インストールする」をタップして導入を実行します。",
    },
    {
      step: 5,
      phase: "a",
      duration: 2500,
      tapAt: 850,
      hotspot: '[data-hotspot="step5-open"]',
      title: "インストール完了画面から「開く」",
      desc: "「アプリをインストールしました」が表示されたら「開く」をタップしてPikDro HUDを起動します。",
    },
    {
      step: 6,
      phase: "a",
      duration: 2100,
      tapAt: 800,
      hotspot: ".px-app-switch",
      title: "PikDro HUD 起動・有効化をON",
      desc: "アクセシビリティとオーバーレイ設定後、「HUD有効化」スイッチをONにします。",
    },
    {
      step: 6,
      phase: "b",
      duration: 3100,
      tapAt: 1100,
      hotspot: ".px-floating-mini",
      title: "単価HUD＆ミニアイコンが稼働開始",
      desc: "オファー検知で単価HUDが表示され、ミニアイコンの短押しでいつでも手動確認できます。",
    },
  ];

  const guideRoot = document.getElementById("install-guide-root");
  const phoneScreen = document.getElementById("phone-screen");
  const tapGuide = document.getElementById("tap-guide");
  const playToggleBtn = document.getElementById("guide-play-toggle");
  const prevBtn = document.getElementById("guide-prev-btn");
  const nextBtn = document.getElementById("guide-next-btn");
  const speedButtons = [...document.querySelectorAll("[data-speed]")];
  const jumpButtons = [...document.querySelectorAll("[data-goto-step]")];
  const stepCounterEl = document.getElementById("guide-step-counter");
  const progressFillEl = document.getElementById("guide-progress-fill");
  const stepTitleEl = document.getElementById("guide-step-title");
  const stepDescEl = document.getElementById("guide-step-desc");

  let frameIndex = 0;
  let speed = 1;
  let isPlaying = !reducedMotion.matches;
  let userPaused = reducedMotion.matches;
  let inView = false;
  let frameTimer = 0;
  let tapTimer = 0;
  let snapTimer = 0;

  function clearGuideTimers() {
    window.clearTimeout(frameTimer);
    window.clearTimeout(tapTimer);
    window.clearTimeout(snapTimer);
  }

  function locateTargetCenter(target) {
    if (!phoneScreen || !target) return null;
    let x = target.offsetWidth * 0.5;
    let y = target.offsetHeight * 0.5;
    let node = target;
    while (node && node !== phoneScreen) {
      x += node.offsetLeft;
      y += node.offsetTop;
      node = node.offsetParent;
    }
    return { x, y };
  }

  function positionTapGuide(selector) {
    if (!phoneScreen || !tapGuide) return;
    const scene = phoneScreen.querySelector(`.px-scene[data-scene-step="${phoneScreen.dataset.step}"]`);
    const target = scene?.querySelector(selector);
    const coords = locateTargetCenter(target);
    if (!coords) {
      tapGuide.classList.remove("is-visible");
      return;
    }
    tapGuide.style.transform = `translate3d(${Math.round(coords.x)}px, ${Math.round(coords.y)}px, 0)`;
    tapGuide.classList.add("is-visible");
  }

  function triggerTapRipple() {
    if (!tapGuide || reducedMotion.matches) return;
    tapGuide.classList.remove("is-tapping");
    void tapGuide.offsetWidth;
    tapGuide.classList.add("is-tapping");
  }

  function updateGuideUI() {
    const frame = GUIDE_FRAMES[frameIndex];
    if (!frame || !phoneScreen) return;

    phoneScreen.dataset.step = String(frame.step);
    phoneScreen.dataset.phase = frame.phase;

    if (stepCounterEl) stepCounterEl.textContent = `STEP ${frame.step} / 6`;
    if (progressFillEl) progressFillEl.style.transform = `scaleX(${(frame.step / 6).toFixed(4)})`;
    if (stepTitleEl) stepTitleEl.textContent = frame.title;
    if (stepDescEl) stepDescEl.textContent = frame.desc;

    for (const btn of jumpButtons) {
      btn.classList.toggle("is-active", Number(btn.dataset.gotoStep) === frame.step);
    }

    if (playToggleBtn) {
      playToggleBtn.textContent = isPlaying ? "一時停止" : "再生";
    }

    tapGuide?.classList.remove("is-tapping");
    window.requestAnimationFrame(() => positionTapGuide(frame.hotspot));
    window.setTimeout(() => {
      if (GUIDE_FRAMES[frameIndex] === frame) {
        positionTapGuide(frame.hotspot);
      }
    }, 360);
  }

  function scheduleNextFrame() {
    clearGuideTimers();
    if (!isPlaying || !inView) return;

    const frame = GUIDE_FRAMES[frameIndex];
    const scaledDuration = Math.round(frame.duration / speed);
    const scaledTap = Math.round(frame.tapAt / speed);

    snapTimer = window.setTimeout(() => {
      positionTapGuide(frame.hotspot);
    }, Math.min(360, Math.max(120, scaledTap - 140)));

    tapTimer = window.setTimeout(() => {
      positionTapGuide(frame.hotspot);
      triggerTapRipple();
    }, scaledTap);

    frameTimer = window.setTimeout(() => {
      frameIndex = (frameIndex + 1) % GUIDE_FRAMES.length;
      updateGuideUI();
      scheduleNextFrame();
    }, scaledDuration);
  }

  function jumpToStep(stepNum) {
    const idx = GUIDE_FRAMES.findIndex((f) => f.step === stepNum);
    if (idx === -1) return;
    frameIndex = idx;
    updateGuideUI();
    scheduleNextFrame();
  }

  playToggleBtn?.addEventListener("click", () => {
    isPlaying = !isPlaying;
    userPaused = !isPlaying;
    updateGuideUI();
    scheduleNextFrame();
  });

  prevBtn?.addEventListener("click", () => {
    const currentStep = GUIDE_FRAMES[frameIndex].step;
    const prevStep = currentStep <= 1 ? 6 : currentStep - 1;
    jumpToStep(prevStep);
  });

  nextBtn?.addEventListener("click", () => {
    const currentStep = GUIDE_FRAMES[frameIndex].step;
    const nextStep = currentStep >= 6 ? 1 : currentStep + 1;
    jumpToStep(nextStep);
  });

  for (const btn of jumpButtons) {
    btn.addEventListener("click", () => {
      jumpToStep(Number(btn.dataset.gotoStep));
    });
  }

  for (const btn of speedButtons) {
    btn.addEventListener("click", () => {
      speed = Number(btn.dataset.speed) || 1;
      for (const item of speedButtons) {
        item.classList.toggle("is-active", item === btn);
      }
      scheduleNextFrame();
    });
  }

  if (guideRoot && "IntersectionObserver" in window) {
    const guideObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          inView = entry.isIntersecting;
          if (inView && !userPaused && !reducedMotion.matches) {
            isPlaying = true;
            updateGuideUI();
            scheduleNextFrame();
          } else if (!inView) {
            clearGuideTimers();
          }
        }
      },
      { threshold: 0.2 }
    );
    guideObserver.observe(guideRoot);
  } else {
    inView = true;
    scheduleNextFrame();
  }

  window.addEventListener(
    "resize",
    () => {
      positionTapGuide(GUIDE_FRAMES[frameIndex].hotspot);
    },
    { passive: true }
  );

  updateGuideUI();

  /* ==================== 6. ACCESSIBLE TABS ==================== */
  for (const widget of document.querySelectorAll("[data-tabs]")) {
    const tabs = [...widget.querySelectorAll('[role="tab"]')];
    const panels = [...widget.querySelectorAll('[role="tabpanel"]')];
    if (!tabs.length || tabs.length !== panels.length) continue;

    const hasFocusGroup = Object.hasOwn(HTMLElement.prototype, "focusGroup");

    function selectTab(targetTab, moveFocus = false) {
      const idx = tabs.indexOf(targetTab);
      if (idx === -1) return;

      tabs.forEach((tab, i) => {
        const selected = i === idx;
        tab.setAttribute("aria-selected", String(selected));
        tab.toggleAttribute("focusgroupstart", selected);
        if (!hasFocusGroup) {
          tab.tabIndex = selected ? 0 : -1;
        }
      });

      panels.forEach((panel, i) => {
        const selected = i === idx;
        if (selected) {
          panel.removeAttribute("hidden");
          panel.tabIndex = 0;
        } else {
          panel.hidden = "until-found";
          panel.removeAttribute("tabindex");
        }
      });

      targetTab.scrollIntoView({ block: "nearest", inline: "nearest" });
      if (moveFocus) targetTab.focus();
    }

    tabs.forEach((tab, index) => {
      if (!hasFocusGroup) {
        tab.tabIndex = tab.getAttribute("aria-selected") === "true" ? 0 : -1;
      }

      tab.addEventListener("click", () => selectTab(tab, false));

      if (!hasFocusGroup) {
        tab.addEventListener("keydown", (event) => {
          let nextIndex = -1;
          if (event.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
          else if (event.key === "ArrowLeft") nextIndex = (index - 1 + tabs.length) % tabs.length;
          else if (event.key === "Home") nextIndex = 0;
          else if (event.key === "End") nextIndex = tabs.length - 1;

          if (nextIndex !== -1) {
            event.preventDefault();
            selectTab(tabs[nextIndex], true);
          }
        });
      }
    });

    panels.forEach((panel) => {
      panel.addEventListener("beforematch", () => {
        const matchingTab = tabs.find((t) => t.id === panel.getAttribute("aria-labelledby"));
        if (matchingTab) selectTab(matchingTab, false);
      });
    });
  }
})();
