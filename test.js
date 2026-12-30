(() => {
  const wordmark = document.querySelector(".wordmark");
  if (!wordmark) return;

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
})();