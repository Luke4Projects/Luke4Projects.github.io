// Live Pong court: move your mouse to control the left paddle.
// With no mouse input, both paddles are played by a simple AI.
(() => {
  const canvas = document.getElementById("pong-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  const W = 800, H = 480;
  const PADDLE_W = 10, PADDLE_H = 90, RADIUS = 8, WIN_SCORE = 7;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  ctx.scale(dpr, dpr);

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const left = { x: 24, y: (H - PADDLE_H) / 2, score: 0 };
  const right = { x: W - 24 - PADDLE_W, y: (H - PADDLE_H) / 2, score: 0 };
  const ball = { x: W / 2, y: H / 2, vx: 0, vy: 0, speed: 5 };
  let pointerY = null;

  function serve(dir) {
    const angle = (Math.random() - 0.5) * 0.8;
    ball.x = W / 2;
    ball.y = H / 2;
    ball.speed = 5;
    ball.vx = Math.cos(angle) * ball.speed * dir;
    ball.vy = Math.sin(angle) * ball.speed;
  }

  function movePaddle(p, targetY, maxStep) {
    p.y = clamp(p.y + clamp(targetY - (p.y + PADDLE_H / 2), -maxStep, maxStep), 0, H - PADDLE_H);
  }

  function aiTarget(towardsBall) {
    return towardsBall ? ball.y : H / 2;
  }

  function bounce(paddle, dir) {
    const offset = clamp((ball.y - (paddle.y + PADDLE_H / 2)) / (PADDLE_H / 2), -1, 1);
    const angle = offset * (Math.PI / 4);
    ball.speed = Math.min(ball.speed + 0.4, 11);
    ball.vx = Math.cos(angle) * ball.speed * dir;
    ball.vy = Math.sin(angle) * ball.speed;
  }

  function update(dt) {
    if (pointerY !== null) movePaddle(left, pointerY, 12 * dt);
    else movePaddle(left, aiTarget(ball.vx < 0), 3.6 * dt);
    movePaddle(right, aiTarget(ball.vx > 0), 3.6 * dt);

    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;

    if (ball.y - RADIUS < 0) { ball.y = RADIUS; ball.vy = Math.abs(ball.vy); }
    if (ball.y + RADIUS > H) { ball.y = H - RADIUS; ball.vy = -Math.abs(ball.vy); }

    const hitsY = (p) => ball.y > p.y - RADIUS && ball.y < p.y + PADDLE_H + RADIUS;
    if (ball.vx < 0 && ball.x - RADIUS <= left.x + PADDLE_W && ball.x > left.x && hitsY(left)) {
      ball.x = left.x + PADDLE_W + RADIUS;
      bounce(left, 1);
    } else if (ball.vx > 0 && ball.x + RADIUS >= right.x && ball.x < right.x + PADDLE_W && hitsY(right)) {
      ball.x = right.x - RADIUS;
      bounce(right, -1);
    }

    if (ball.x < -RADIUS) { right.score++; serve(1); }
    else if (ball.x > W + RADIUS) { left.score++; serve(-1); }
    if (left.score >= WIN_SCORE || right.score >= WIN_SCORE) left.score = right.score = 0;
  }

  function draw() {
    ctx.fillStyle = "#12263f";
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 12]);
    ctx.beginPath();
    ctx.moveTo(W / 2, 0);
    ctx.lineTo(W / 2, H);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.font = "64px Quantico, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(left.score, W / 2 - 70, 80);
    ctx.fillText(right.score, W / 2 + 70, 80);

    ctx.fillStyle = "#fff";
    ctx.fillRect(left.x, left.y, PADDLE_W, PADDLE_H);
    ctx.fillRect(right.x, right.y, PADDLE_W, PADDLE_H);

    ctx.fillStyle = "#e8a317";
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, RADIUS, 0, Math.PI * 2);
    ctx.fill();
  }

  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    const rect = canvas.getBoundingClientRect();
    pointerY = ((e.clientY - rect.top) / rect.height) * H;
  });
  canvas.addEventListener("pointerleave", () => { pointerY = null; });

  serve(Math.random() < 0.5 ? -1 : 1);
  if (reduceMotion) { draw(); return; }

  let running = true, last = performance.now();
  new IntersectionObserver(([entry]) => {
    running = entry.isIntersecting;
    last = performance.now();
  }).observe(canvas);

  function frame(now) {
    if (running) {
      const dt = Math.min((now - last) / 16.67, 2);
      update(dt);
      draw();
    }
    last = now;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
