import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';

export type DealCard = {
  content: ReactNode;
  label: string;
};

type Props = {
  cards: DealCard[];
  columns?: number;
  aspect?: number;
  radius?: number;
  length?: number;
  tint?: string;
  tintInk?: string;
  curl?: number;
  headroom?: number;
  footroom?: number;
  children?: ReactNode;
  className?: string;
};

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t: number) => t * t * (3 - 2 * t);

function Face({ card }: { card: DealCard }) {
  return (
    <>
      <div className="cd-layer">{card.content}</div>
      <div
        className="cd-layer cd-layer-tint"
        style={{
          ['--deal-bg' as string]: 'var(--tint)',
          ['--deal-ink' as string]: 'var(--tint-ink)',
          ['--deal-mute' as string]: 'color-mix(in srgb, var(--tint-ink) 78%, transparent)',
          opacity: 'var(--fill, 0)',
          pointerEvents: 'none',
        }}
      >
        {card.content}
      </div>
    </>
  );
}

/**
 * Lightweight GPU-composited 3D card deal section.
 * Uses 1 GPU layer per card (no nested clip-path strips) so mobile & laptop scrolling stays 60fps.
 */
export function CardDeal({
  cards,
  columns = 2,
  aspect = 0.54,
  radius = 22,
  length = 1.25,
  tint = '#F97316',
  tintInk = '#FFFFFF',
  headroom = 0.3,
  footroom = 0.08,
  children,
  className = '',
}: Props) {
  const section = useRef<HTMLElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  const settings = useRef({
    columns,
    aspect,
    length,
    headroom,
    footroom,
  });

  useEffect(() => {
    settings.current = { columns, aspect, length, headroom, footroom };
  });

  useEffect(() => {
    const sec = section.current;
    const pane = panel.current;
    if (!sec || !pane) return;

    const els = [...pane.querySelectorAll<HTMLDivElement>('[data-card]')];
    const light = pane.querySelector<HTMLDivElement>('[data-light]');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const n = els.length;
    let raf = 0;
    let then = performance.now();
    let P = -1;
    let W = 0;
    let H = 0;
    let size = { w: 0, h: 0 };
    let grid: { x: number; y: number }[] = [];
    let overflow = 0;
    let side: number[] = [];
    let box = { x: 0, y: 0, w: 0, h: 0 };
    const glow = { x: 0, y: 0, tx: 0, ty: 0 };

    const layout = () => {
      W = pane.clientWidth;
      H = pane.clientHeight;
      const { columns: colsCfg, aspect: asp, length: len, headroom: hr, footroom: fr } =
        settings.current;
      const phone = W < 640;
      const cols = phone ? 1 : Math.min(colsCfg, n);
      const rows = Math.ceil(n / cols);
      const gap = phone ? 12 : Math.min(22, Math.max(12, W * 0.015));
      const availW = Math.min(W * 0.9, 1100);
      const effHeadroom = phone ? Math.max(hr, 0.25) : hr;
      const effAspect = phone ? Math.min(asp, 0.5) : asp;

      const headerEl = pane.querySelector<HTMLElement>('.cd-header-overlay');
      const headerBottom = headerEl
        ? headerEl.offsetTop + headerEl.offsetHeight
        : H * effHeadroom;
      const topClearance = Math.max(H * effHeadroom, headerBottom + 24);
      const availH = Math.max(180, H - topClearance - H * fr);

      const w = phone
        ? Math.min(availW, 500)
        : Math.min(
            (availW - gap * (cols - 1)) / cols,
            (availH - gap * (rows - 1)) / rows / effAspect,
          );
      size = { w, h: w * effAspect };
      const totalW = cols * w + (cols - 1) * gap;
      const totalH = rows * size.h + (rows - 1) * gap;
      overflow = Math.max(0, totalH - availH);
      const top = topClearance + Math.max(0, (availH - totalH) / 2) - H / 2;

      side = els.map((_, i) =>
        cols === 1 ? (i % 2 ? 1 : -1) : i % cols < cols / 2 ? -1 : 1,
      );
      grid = els.map((_, i) => {
        const r = Math.floor(i / cols);
        const c = i % cols;
        return {
          x: -totalW / 2 + c * (w + gap) + w / 2,
          y: top + r * (size.h + gap) + size.h / 2,
        };
      });
      box = { x: -totalW / 2, y: top, w: totalW, h: totalH };
      els.forEach((el) => {
        el.style.width = `${w}px`;
        el.style.height = `${size.h}px`;
        el.style.margin = `${-size.h / 2}px 0 0 ${-w / 2}px`;
      });
      pane.style.perspective = `${Math.max(900, W * 1.1)}px`;
      sec.style.height = `calc(${phone ? Math.min(len, 1.35) : len} * 100svh + ${Math.round(overflow * 1.2)}px)`;
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - then) / 1000);
      then = now;

      const rect = sec.getBoundingClientRect();
      const target = reduced
        ? 1
        : clamp((H * 0.48 - rect.top) / Math.max(1, rect.height - H * 0.52));
      P = P < 0 ? target : P + (target - P) * (1 - Math.exp(-dt * 14));
      pane.style.setProperty('--p', P.toFixed(4));

      const FLIGHT = n > 1 ? 0.72 / (1 + (n - 1) * 0.24) : 0.72;
      const STEP = FLIGHT * 0.24;
      const pt = clamp((P - FLIGHT * 0.75) / Math.max(0.05, 0.92 - FLIGHT * 0.75));
      const pan = overflow * smooth(pt);
      pane.style.setProperty('--pan', pan.toFixed(1));

      const isMobile = W < 768;
      let landed = 0;

      els.forEach((el, i) => {
        const g = { x: grid[i].x, y: grid[i].y - pan };
        const s = side[i];
        const run = reduced ? 9 : (P - i * STEP) / FLIGHT;
        const t = clamp(run);
        const e = 1 - (1 - t) ** 1.6;
        const u = 1 - e;
        const from = {
          x: g.x + s * W * 0.14,
          y: H / 2 + size.h * 0.55,
        };
        const via = { x: g.x + s * W * 0.02, y: g.y + H * 0.2 };
        const x = u * u * from.x + 2 * u * e * via.x + e * e * g.x;
        const y = u * u * from.y + 2 * u * e * via.y + e * e * g.y;
        const z = isMobile ? 0 : Math.sin(Math.PI * t) * 90;
        const v = (1 - t) ** 1.6;
        const rx = (isMobile ? 12 : 20) * v;
        const ry = -s * (isMobile ? 20 : 40) * v ** 1.3;
        const rz = -s * (isMobile ? 12 : 32) * v ** 1.2;

        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg)`;
        el.style.opacity = t <= 0 ? '0' : '1';

        const fill = reduced
          ? 0
          : smooth(clamp(t / 0.5)) * (1 - smooth(clamp((run - 0.9) / 0.35)));
        el.style.setProperty('--fill', fill.toFixed(3));
        landed += smooth(clamp((t - 0.55) / 0.45)) / n;
      });

      pane.style.setProperty('--form', landed.toFixed(3));

      if (light && !isMobile) {
        const k = 1 - Math.exp(-dt * 8);
        glow.x += (glow.tx - glow.x) * k;
        glow.y += (glow.ty - glow.y) * k;
        light.style.setProperty('--gx', `${(W / 2 + glow.x).toFixed(1)}px`);
        light.style.setProperty('--gy', `${(H / 2 + glow.y).toFixed(1)}px`);
      }

      const moving =
        Math.abs(target - P) > 5e-4 ||
        (!isMobile && Math.abs(glow.tx - glow.x) + Math.abs(glow.ty - glow.y) > 0.8);
      if (visible && moving) {
        raf = requestAnimationFrame(frame);
      } else {
        running = false;
      }
    };

    let running = false;
    let visible = true;
    const wake = () => {
      if (running || !visible) return;
      running = true;
      then = performance.now();
      raf = requestAnimationFrame(frame);
    };

    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        wake();
      },
      { rootMargin: '120px' },
    );
    io.observe(sec);
    addEventListener('scroll', wake, { passive: true });

    layout();
    const ro = new ResizeObserver(() => {
      layout();
      wake();
    });
    ro.observe(pane);
    wake();

    const onMove = (e: PointerEvent) => {
      if (W < 768) return;
      const b = pane.getBoundingClientRect();
      glow.tx = e.clientX - b.left - b.width / 2;
      glow.ty = e.clientY - b.top - b.height / 2;
      wake();
    };
    const onLeave = () => {
      glow.tx = 0;
      glow.ty = box.y + box.h / 2;
      wake();
    };
    onLeave();
    pane.addEventListener('pointermove', onMove);
    pane.addEventListener('pointerleave', onLeave);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      removeEventListener('scroll', wake);
      ro.disconnect();
      pane.removeEventListener('pointermove', onMove);
      pane.removeEventListener('pointerleave', onLeave);
    };
  }, [cards.length]);

  return (
    <section
      ref={section}
      className={`cd-section ${className}`.trim()}
      style={{ height: `calc(${length} * 100svh)` }}
    >
      <div
        ref={panel}
        className="cd-panel"
        style={
          {
            '--tint': tint,
            '--tint-ink': tintInk,
            '--radius': `${radius}px`,
            '--p': 0,
            '--form': 0,
            '--pan': 0,
          } as CSSProperties
        }
      >
        {children}
        <div data-light aria-hidden="true" className="cd-light" />
        <div className="cd-stage" aria-hidden="true">
          {cards.map((card, i) => (
            <div key={i} data-card className="cd-card" style={{ opacity: 0 }}>
              <div
                data-flat
                className="cd-flat"
                style={{ borderRadius: 'var(--radius)' }}
              >
                <Face card={card} />
              </div>
            </div>
          ))}
        </div>
        <ul className="cd-sr-only">
          {cards.map((c, i) => (
            <li key={i}>{c.label}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default CardDeal;
