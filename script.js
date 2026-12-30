const h1 = document.querySelector("h1");
const toggleBtn = document.getElementById("theme-toggle");
const themeColorMeta = document.querySelector('meta[name="theme-color"]');

let dragX = 0;
let dragY = 0;
let startPointerX = 0;
let startPointerY = 0;
let startDragX = 0;
let startDragY = 0;
let baseLeft = 0;
let baseTop = 0;
let headingWidth = 0;
let headingHeight = 0;
let isDragging = false;

function setDragPosition(x, y) {
  dragX = x;
  dragY = y;
  h1.style.setProperty("--drag-x", `${dragX}px`);
  h1.style.setProperty("--drag-y", `${dragY}px`);
}

function getToggleClearance() {
  if (!toggleBtn) return 0;
  const bottomOffset = window.innerWidth <= 768 ? 50 : 30;
  return toggleBtn.offsetHeight + bottomOffset;
}

function captureBaseMetrics() {
  const rect = h1.getBoundingClientRect();
  const bounceY = parseFloat(getComputedStyle(h1).getPropertyValue("--bounce-y")) || 0;
  baseLeft = rect.left - dragX;
  baseTop = rect.top - dragY - bounceY;
  headingWidth = rect.width;
  headingHeight = rect.height;
}

function clampDrag(nextX, nextY) {
  const minX = -baseLeft;
  const maxX = Math.max(minX, window.innerWidth - headingWidth - baseLeft);
  const minY = -baseTop;
  const maxY = Math.max(minY, window.innerHeight - headingHeight - getToggleClearance() - baseTop);

  return {
    x: Math.max(minX, Math.min(maxX, nextX)),
    y: Math.max(minY, Math.min(maxY, nextY)),
  };
}

let recenterTimer = null;

function clearRecentering() {
  if (recenterTimer) {
    clearTimeout(recenterTimer);
    recenterTimer = null;
  }
  h1.classList.remove("is-recentering");
}

function recenterHeading() {
  if (dragX === 0 && dragY === 0) return;
  clearRecentering();
  h1.classList.add("is-recentering");
  setDragPosition(0, 0);
  recenterTimer = setTimeout(clearRecentering, 650);
}

function beginDrag(clientX, clientY) {
  clearRecentering();
  isDragging = true;
  captureBaseMetrics();
  startPointerX = clientX;
  startPointerY = clientY;
  startDragX = dragX;
  startDragY = dragY;
  h1.classList.add("is-dragging");
}

function updateDrag(clientX, clientY) {
  if (!isDragging) return;
  const clamped = clampDrag(
    startDragX + (clientX - startPointerX),
    startDragY + (clientY - startPointerY)
  );
  setDragPosition(clamped.x, clamped.y);
}

function endDrag() {
  if (!isDragging) return;
  isDragging = false;
  h1.classList.remove("is-dragging");
}

h1.addEventListener("dragstart", (e) => {
  e.preventDefault();
});

h1.addEventListener("dblclick", (e) => {
  e.preventDefault();
  recenterHeading();
});

h1.addEventListener("mousedown", (e) => {
  if (e.button !== 0) return;
  e.preventDefault();
  beginDrag(e.clientX, e.clientY);
});

document.addEventListener("mousemove", (e) => {
  updateDrag(e.clientX, e.clientY);
});

document.addEventListener("mouseup", endDrag);
window.addEventListener("blur", endDrag);

h1.addEventListener("touchstart", (e) => {
  const touch = e.touches[0];
  if (!touch) return;
  beginDrag(touch.clientX, touch.clientY);
}, { passive: true });

document.addEventListener("touchmove", (e) => {
  if (!isDragging) return;
  const touch = e.touches[0];
  if (!touch) return;
  updateDrag(touch.clientX, touch.clientY);
  e.preventDefault();
}, { passive: false });

document.addEventListener("touchend", endDrag);
document.addEventListener("touchcancel", endDrag);

window.addEventListener("resize", () => {
  captureBaseMetrics();
  const clamped = clampDrag(dragX, dragY);
  setDragPosition(clamped.x, clamped.y);
});

const trailing = document.querySelector("#trailing");
if (trailing) {
  trailing.addEventListener("animationend", () => {
    document.title = "With Care, from Joey";
  });
}

function getSavedTheme() {
  try {
    return localStorage.getItem("theme");
  } catch (e) {
    return null;
  }
}

function saveTheme(isDark) {
  try {
    localStorage.setItem("theme", isDark ? "dark" : "light");
  } catch (e) {}
}

// Function to apply theme based on isDark boolean
function applyTheme(isDark) {
  document.documentElement.classList.toggle("dark-mode", isDark);
  document.documentElement.classList.toggle("light-mode", !isDark);
  document.body.classList.toggle("dark-mode", isDark);
  document.body.classList.toggle("light-mode", !isDark);

  if (toggleBtn) {
    toggleBtn.setAttribute("aria-pressed", String(isDark));
    toggleBtn.setAttribute(
      "aria-label",
      isDark ? "Switch to light mode" : "Switch to dark mode"
    );
  }

  if (themeColorMeta) {
    themeColorMeta.setAttribute("content", isDark ? "#000000" : "#ffffff");
  }
}

// Sync initial theme state with head init script
applyTheme(document.documentElement.classList.contains("dark-mode"));

// Follow OS theme changes when user has not set a manual preference
if (window.matchMedia) {
  const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");
  const handleSystemChange = (e) => {
    if (!getSavedTheme()) {
      applyTheme(e.matches);
    }
  };
  if (darkQuery.addEventListener) {
    darkQuery.addEventListener("change", handleSystemChange);
  } else if (darkQuery.addListener) {
    darkQuery.addListener(handleSystemChange);
  }
}

// Manual theme toggle button
if (toggleBtn) {
  toggleBtn.addEventListener("click", () => {
    const isCurrentlyDark = document.documentElement.classList.contains("dark-mode");
    const nextIsDark = !isCurrentlyDark;
    saveTheme(nextIsDark);
    applyTheme(nextIsDark);
  });
}
