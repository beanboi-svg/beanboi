(() => {
  const root = document.documentElement;
  const wordmark = document.querySelector(".wordmark");
  const trailing = document.querySelector(".wordmark__trailing");
  const switcher = document.querySelector(".theme-switcher");
  const themeColorMeta = document.querySelector('meta[name="theme-color"]');

  let dragX = 0;
  let dragY = 0;
  let pendingX = 0;
  let pendingY = 0;
  let dragRafId = 0;
  let startPointerX = 0;
  let startPointerY = 0;
  let startDragX = 0;
  let startDragY = 0;
  let minX = 0;
  let maxX = 0;
  let minY = 0;
  let maxY = 0;
  let isDragging = false;
  let recenterTimer = 0;

  function setPosition(x, y) {
    dragX = x;
    dragY = y;
    wordmark.style.setProperty("--x", `${x}px`);
    wordmark.style.setProperty("--y", `${y}px`);
  }

  function flushPosition() {
    dragRafId = 0;
    setPosition(pendingX, pendingY);
  }

  function schedulePosition(x, y) {
    pendingX = x;
    pendingY = y;
    if (!dragRafId) {
      dragRafId = requestAnimationFrame(flushPosition);
    }
  }

  function captureBounds() {
    const rect = wordmark.getBoundingClientRect();
    const bounceY = parseFloat(wordmark.style.getPropertyValue("--bounce-y")) || 0;
    const baseLeft = rect.left - dragX;
    const baseTop = rect.top - dragY - bounceY;
    const bottomOffset = window.innerWidth <= 768 ? 50 : 30;
    const switcherClearance = switcher ? switcher.offsetHeight + bottomOffset : 0;

    minX = -baseLeft;
    maxX = Math.max(minX, window.innerWidth - rect.width - baseLeft);
    minY = -baseTop;
    maxY = Math.max(minY, window.innerHeight - rect.height - switcherClearance - baseTop);
  }

  function clamp(value, min, max) {
    return value < min ? min : value > max ? max : value;
  }

  function clearRecentering() {
    if (recenterTimer) {
      clearTimeout(recenterTimer);
      recenterTimer = 0;
    }
    wordmark.classList.remove("is-recentering");
  }

  function recenter() {
    if (dragX === 0 && dragY === 0) return;
    clearRecentering();
    wordmark.classList.add("is-recentering");
    setPosition(0, 0);
    recenterTimer = setTimeout(clearRecentering, 650);
  }

  function updateDrag(clientX, clientY) {
    if (!isDragging) return;
    schedulePosition(
      clamp(startDragX + (clientX - startPointerX), minX, maxX),
      clamp(startDragY + (clientY - startPointerY), minY, maxY)
    );
  }

  function onMouseMove(e) {
    updateDrag(e.clientX, e.clientY);
  }

  function onTouchMove(e) {
    const touch = e.touches[0];
    if (!touch) return;
    updateDrag(touch.clientX, touch.clientY);
    e.preventDefault();
  }

  function endDrag() {
    if (!isDragging) return;
    isDragging = false;
    if (dragRafId) {
      cancelAnimationFrame(dragRafId);
      flushPosition();
    }
    wordmark.classList.remove("is-dragging");
    document.removeEventListener("mousemove", onMouseMove);
    document.removeEventListener("mouseup", endDrag);
    document.removeEventListener("touchmove", onTouchMove);
    document.removeEventListener("touchend", endDrag);
    document.removeEventListener("touchcancel", endDrag);
    window.removeEventListener("blur", endDrag);
  }

  function beginDrag(clientX, clientY) {
    clearRecentering();
    isDragging = true;
    captureBounds();
    startPointerX = clientX;
    startPointerY = clientY;
    startDragX = dragX;
    startDragY = dragY;
    wordmark.classList.add("is-dragging");
    document.addEventListener("mousemove", onMouseMove);
    document.addEventListener("mouseup", endDrag);
    document.addEventListener("touchmove", onTouchMove, { passive: false });
    document.addEventListener("touchend", endDrag);
    document.addEventListener("touchcancel", endDrag);
    window.addEventListener("blur", endDrag);
  }

  if (wordmark) {
    wordmark.addEventListener("dragstart", (e) => e.preventDefault());
    wordmark.addEventListener("dblclick", (e) => {
      e.preventDefault();
      recenter();
    });
    wordmark.addEventListener("mousedown", (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      beginDrag(e.clientX, e.clientY);
    });
    wordmark.addEventListener("touchstart", (e) => {
      const touch = e.touches[0];
      if (touch) beginDrag(touch.clientX, touch.clientY);
    }, { passive: true });

    window.addEventListener("resize", () => {
      captureBounds();
      setPosition(clamp(dragX, minX, maxX), clamp(dragY, minY, maxY));
    }, { passive: true });
  }

  if (trailing) {
    trailing.addEventListener("animationend", () => {
      document.title = "With Care, from Joey";
    }, { once: true });
  }

  const darkQuery = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

  function getSavedMode() {
    try {
      const saved = localStorage.getItem("theme");
      return saved === "light" || saved === "dark" ? saved : "system";
    } catch {
      return "system";
    }
  }

  function saveMode(mode) {
    try {
      if (mode === "system") {
        localStorage.removeItem("theme");
      } else {
        localStorage.setItem("theme", mode);
      }
    } catch {}
  }

  function applyMode(mode) {
    const prefersDark = Boolean(darkQuery && darkQuery.matches);
    const theme = mode === "system" ? (prefersDark ? "dark" : "light") : mode;

    root.dataset.themeMode = mode;
    root.dataset.theme = theme;

    if (switcher) {
      switcher.setAttribute("aria-label", `Theme: ${mode}. Click to switch theme`);
    }
    if (themeColorMeta) {
      themeColorMeta.setAttribute("content", theme === "dark" ? "#000000" : "#ffffff");
    }
  }

  let currentMode = getSavedMode();
  applyMode(currentMode);

  if (darkQuery) {
    const onSystemChange = () => {
      if (currentMode === "system") applyMode("system");
    };
    if (darkQuery.addEventListener) {
      darkQuery.addEventListener("change", onSystemChange);
    } else if (darkQuery.addListener) {
      darkQuery.addListener(onSystemChange);
    }
  }

  if (switcher) {
    const enableSwitcher = () => {
      switcher.disabled = false;
    };
    switcher.addEventListener("animationend", enableSwitcher, { once: true });
    setTimeout(enableSwitcher, 5100);

    switcher.addEventListener("click", () => {
      if (switcher.disabled) return;
      const prefersDark = Boolean(darkQuery && darkQuery.matches);
      const firstManual = prefersDark ? "light" : "dark";
      const secondManual = prefersDark ? "dark" : "light";

      currentMode =
        currentMode === "system"
          ? firstManual
          : currentMode === firstManual
            ? secondManual
            : "system";

      saveMode(currentMode);
      applyMode(currentMode);
    });
  }

  if (wordmark) {
    let inputBuffer = "";
    let effectRafId = 0;
    let audio = null;

    function stopEffect() {
      if (!effectRafId) return;
      cancelAnimationFrame(effectRafId);
      effectRafId = 0;
      wordmark.style.color = "";
      wordmark.style.setProperty("--bounce-y", "0px");
      wordmark.classList.remove("is-rainbow");
    }

    function startEffect() {
      if (effectRafId) return;

      if (!audio) {
        audio = new Audio("./assets/awesome.mp3");
        audio.addEventListener("ended", stopEffect);
      }

      wordmark.classList.add("is-rainbow");
      const startTime = performance.now();

      function tick(now) {
        const elapsed = now - startTime;
        const hue = (elapsed * 0.83) % 360;
        const bounce = Math.abs(Math.sin(elapsed * 0.008)) * 20;
        wordmark.style.color = `hsl(${hue}, 100%, 50%)`;
        wordmark.style.setProperty("--bounce-y", `${bounce.toFixed(1)}px`);
        effectRafId = requestAnimationFrame(tick);
      }

      effectRafId = requestAnimationFrame(tick);
      audio.currentTime = 0;
      audio.play().catch(() => {});
    }

    window.addEventListener("keydown", (e) => {
      if (e.key.length !== 1) return;
      const char = e.key.toLowerCase();
      if (char < "a" || char > "z") return;

      inputBuffer = (inputBuffer + char).slice(-7);
      if (inputBuffer === "awesome") {
        startEffect();
        inputBuffer = "";
      }
    });
  }
})();
