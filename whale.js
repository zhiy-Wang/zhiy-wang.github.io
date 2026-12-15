(() => {
  const ocean = document.querySelector('.ocean');
  const canvas = ocean.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const { width, height } = canvas;
  const frame = ctx.createImageData(width, height);
  const pixels = new Uint32Array(frame.data.buffer);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const raw = atob(whalePoints);
  const count = raw.length / 3;
  const x = new Float32Array(count);
  const y = new Float32Array(count);
  const fin = new Float32Array(count);
  const density = new Float32Array(count);

  // Model space is 600 × 400, with the snout on the right and y increasing down.
  for (let i = 0; i < count; i++) {
    const bits = raw.charCodeAt(3*i) << 16 | raw.charCodeAt(3*i+1) << 8 | raw.charCodeAt(3*i+2);
    x[i] = (bits >> 13) / 3;
    y[i] = ((bits >> 2) & 2047) / 3;
    density[i] = [240, 410, 610, 790][bits & 3];
    // The near flipper folds back from the shoulder at (341, 220).
    if (x[i] > 235 && x[i] < 364 && y[i] > 235) {
      fin[i] = Math.min(1, (y[i] - 235) / 45);
    }
  }

  const dx = new Float32Array(600);
  const dy = new Float32Array(600);
  const ink = 0xb44418;
  function draw(time) {
    const beat = time * Math.PI * 2 / 4.8;
    const lift = 8 * Math.sin(beat / 2);
    const glide = 8 * Math.sin(beat / 2 - 1);
    // A travelling wave grows toward the flukes. The head counter-pitches slightly.
    for (let j = 0; j < 600; j++) {
      const tail = Math.max(0, (370 - j) / 370);
      const bend = 39 * tail * tail * Math.sin(beat - tail * 2.7);
      dx[j] = glide + bend * .32;
      dy[j] = lift + bend + (j - 360) * .025 * Math.sin(beat);
    }
    const sweep = Math.sin(beat - 1.2) * .1;
    const roll = .065 * Math.cos(beat - 1.2);
    pixels.fill(0);
    for (let i = 0; i < count; i++) {
      const j = x[i] | 0;
      const span = (y[i] - 220) * fin[i];
      const u = 2 * (x[i] + dx[j] + span * sweep);
      const v = 2 * (y[i] + dy[j] + span * roll);
      const a = Math.floor(u), b = Math.floor(v);
      if (a < 0 || a >= width-1 || b < 0 || b >= height-1) continue;
      // Distribute each ink dot over four pixels to avoid flicker during slow movement.
      const k = b * width + a;
      const left = density[i] * (1 - (u-a)), right = density[i] - left;
      const bottom = v-b;
      paint(k, left * (1-bottom));
      paint(k+1, right * (1-bottom));
      paint(k+width, left * bottom);
      paint(k+width+1, right * bottom);
    }
    ctx.putImageData(frame, 0, 0);
  }
  function paint(k, opacity) {
    const alpha = pixels[k] >>> 24;
    pixels[k] = ink | (alpha + (255-alpha) * Math.min(1, opacity/255)) << 24;
  }

  let playing = !motion.matches;
  let visible = false;
  let request, previous = 0, elapsed = 0;
  function tick(now) {
    if (now - previous >= 1000 / 30 - 1) {
      elapsed += Math.min(now - previous, 80) / 1000;
      previous = now;
      draw(elapsed);
    }
    request = requestAnimationFrame(tick);
  }
  function update() {
    ocean.setAttribute('aria-label', (playing ? 'Pause' : 'Play') + ' whale animation');
    cancelAnimationFrame(request);
    if (playing && visible && !document.hidden) {
      previous = performance.now();
      request = requestAnimationFrame(tick);
    }
  }
  draw(0);
  ocean.onclick = () => { playing = !playing; update(); };
  motion.onchange = () => { playing = !motion.matches; update(); };
  document.addEventListener('visibilitychange', update);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  }).observe(ocean);
})();
