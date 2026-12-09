import { prefersReducedMotion } from '../motion';

/**
 * Branch sperimentale di animazioni: pochi petali e stelle che scendono piano su
 * un canvas dentro `host`. Si scostano dal puntatore e il ciclo si
 * ferma quando il contenitore esce dallo schermo. Restituisce la funzione
 * che smonta tutto.
 */

interface Petal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vr: number;
  sway: number;
  star: boolean;
  hue: number;
}

const COUNT = 22;

export function startPetalField(host: HTMLElement): () => void {
  if (
    typeof window === 'undefined' ||
    typeof IntersectionObserver === 'undefined' ||
    typeof ResizeObserver === 'undefined' ||
    prefersReducedMotion()
  ) {
    return () => undefined;
  }

  const canvas = document.createElement('canvas');
  canvas.className = 'hype-petal-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  host.prepend(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => canvas.remove();

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let w = 0;
  let h = 0;
  const resize = () => {
    w = host.clientWidth;
    h = host.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
  };
  resize();

  const make = (anywhere: boolean): Petal => ({
    x: Math.random() * w,
    y: anywhere ? Math.random() * h : -20,
    vx: (Math.random() - 0.5) * 0.3,
    vy: 0.25 + Math.random() * 0.45,
    size: 3 + Math.random() * 5,
    rot: Math.random() * Math.PI * 2,
    vr: (Math.random() - 0.5) * 0.03,
    sway: Math.random() * Math.PI * 2,
    star: Math.random() < 0.3,
    hue: 320 + Math.random() * 40,
  });
  const petals: Petal[] = Array.from({ length: COUNT }, () => make(true));

  let mx = -9999;
  let my = -9999;
  const onMove = (e: PointerEvent) => {
    const r = host.getBoundingClientRect();
    mx = e.clientX - r.left;
    my = e.clientY - r.top;
  };
  const onLeave = () => {
    mx = my = -9999;
  };
  host.addEventListener('pointermove', onMove, { passive: true });
  host.addEventListener('pointerleave', onLeave);

  let frame = 0;
  let t = 0;
  const draw = () => {
    t += 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    for (const p of petals) {
      // Si scostano dal puntatore entro 90 px, con calma
      const dx = p.x - mx;
      const dy = p.y - my;
      const dist = Math.hypot(dx, dy);
      if (dist < 90 && dist > 0.1) {
        const force = (90 - dist) / 90;
        p.vx += (dx / dist) * force * 0.25;
        p.vy += (dy / dist) * force * 0.25;
      }
      p.vx *= 0.96;
      p.vy = p.vy * 0.96 + 0.015;
      p.x += p.vx + Math.sin(t * 0.015 + p.sway) * 0.3;
      p.y += p.vy;
      p.rot += p.vr;
      if (p.y > h + 20 || p.x < -40 || p.x > w + 40) Object.assign(p, make(false));

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      if (p.star) {
        const s = p.size * 0.8;
        ctx.fillStyle = 'rgb(255 236 170 / 0.7)';
        ctx.shadowColor = '#ffc107';
        ctx.shadowBlur = 6;
        ctx.beginPath();
        for (let i = 0; i < 5; i++) {
          const a = (i * 4 * Math.PI) / 5 - Math.PI / 2;
          ctx.lineTo(Math.cos(a) * s, Math.sin(a) * s);
        }
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = `hsl(${p.hue} 90% 88% / 0.6)`;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    frame = requestAnimationFrame(draw);
  };

  // Gira solo mentre il banner è visibile
  const io = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame);
    if (entry?.isIntersecting) frame = requestAnimationFrame(draw);
  });
  io.observe(host);
  const ro = new ResizeObserver(resize);
  ro.observe(host);

  return () => {
    cancelAnimationFrame(frame);
    io.disconnect();
    ro.disconnect();
    host.removeEventListener('pointermove', onMove);
    host.removeEventListener('pointerleave', onLeave);
    canvas.remove();
  };
}
