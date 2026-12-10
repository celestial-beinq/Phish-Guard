/**
 * "Throwable keyboard keys": brushing the pointer over a key flings it across the
 * viewport. It falls under gravity, bounces off the walls and floor, and once it
 * has rested on the floor for half a second it arcs back to its slot and lands
 * with a squash. Constants are in px and ms.
 */

interface KeyState {
  slot: HTMLElement;
  x: number;
  y: number;
  vx: number;
  vy: number;
  a: number;
  va: number;
  rest: number;
  homing: boolean;
  h0: number;
  hx0: number;
  hy0: number;
  ha0: number;
  raf: number;
}

/** The sounds the physics needs (SoundService provides them). */
export interface KeySoundKit {
  pop(): void;
  bump(strength: number): void;
  thunk(): void;
}

const COOLDOWN = 450;
const GRAVITY = 0.0045;
const HOME_MS = 750;
const REST_BEFORE_HOME = 500;

export class KeyPhysics {
  private layer: HTMLDivElement | null = null;
  private readonly states = new Map<HTMLElement, KeyState>();
  private readonly cooldowns = new WeakMap<HTMLElement, number>();

  constructor(
    private readonly sounds: KeySoundKit,
    /** Height of anything pinned to the top of the viewport (the navbar). */
    private readonly ceiling: () => number,
  ) {}

  launch(key: HTMLElement): void {
    const now = performance.now();
    if (now - (this.cooldowns.get(key) ?? -Infinity) < COOLDOWN) return;
    this.cooldowns.set(key, now);

    let s = this.states.get(key);
    if (!s) {
      const slot = key.parentElement;
      if (!slot) return;
      const r = key.getBoundingClientRect();
      key.style.transition = 'none';
      key.style.width = `${r.width}px`;
      key.style.height = `${r.height}px`;
      key.style.left = `${r.left}px`;
      key.style.top = `${r.top}px`;
      this.ensureLayer().appendChild(key);
      key.classList.add('is-free');
      s = { slot, x: r.left, y: r.top, vx: 0, vy: 0, a: 0, va: 0, rest: 0, homing: false, h0: 0, hx0: 0, hy0: 0, ha0: 0, raf: 0 };
      this.states.set(key, s);
    }

    s.homing = false;
    s.rest = 0;
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
    const speed = 1.7 + Math.random() * 1.1;
    s.vx = Math.cos(angle) * speed;
    s.vy = Math.sin(angle) * speed;
    s.va = (Math.random() - 0.5) * 1.5;

    this.sounds.pop();
    if (!s.raf) this.run(key, s);
  }

  /** Puts every key back in its slot immediately (used on destroy). */
  destroy(): void {
    for (const [key, s] of this.states) {
      cancelAnimationFrame(s.raf);
      this.dock(key, s);
    }
    this.states.clear();
    this.layer?.remove();
    this.layer = null;
  }

  private run(key: HTMLElement, s: KeyState): void {
    let last = performance.now();

    const frame = (t: number) => {
      const dt = Math.min(32, t - last);
      last = t;
      const W = document.documentElement.clientWidth;
      const H = window.innerHeight;
      const w = key.offsetWidth;
      const h = key.offsetHeight;
      const top = this.ceiling();

      if (s.homing) {
        // Target is re-read every frame so scrolling during the flight home still lands in the slot.
        const target = s.slot.getBoundingClientRect();
        const p = Math.min(1, (t - s.h0) / HOME_MS);
        const e = 1 - Math.pow(1 - p, 3);
        s.x = s.hx0 + (target.left - s.hx0) * e;
        s.y = s.hy0 + (target.top - s.hy0) * e - Math.sin(p * Math.PI) * 60;
        s.a = s.ha0 * (1 - e);
        if (p >= 1) {
          this.dock(key, s);
          this.states.delete(key);
          key.animate(
            [{ transform: 'translateY(-18px) scaleY(.9)' }, { transform: 'scaleY(1.06)' }, { transform: 'none' }],
            { duration: 450, easing: 'ease-out' },
          );
          this.sounds.thunk();
          return;
        }
      } else {
        s.vy += GRAVITY * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.a += s.va * dt * 0.5;
        let hit = 0;

        if (s.x < 0) { s.x = 0; hit = Math.abs(s.vx); s.vx = -s.vx * 0.72; s.va = -s.va; }
        if (s.x > W - w) { s.x = W - w; hit = Math.abs(s.vx); s.vx = -s.vx * 0.72; s.va = -s.va; }
        if (s.y < top) { s.y = top; hit = Math.abs(s.vy); s.vy = -s.vy * 0.7; }
        if (s.y > H - h) {
          s.y = H - h;
          if (Math.abs(s.vy) > 0.14) hit = Math.max(hit, Math.abs(s.vy));
          s.vy = -s.vy * 0.52;
          s.vx *= 0.85;
          s.va *= 0.6;
          if (Math.abs(s.vy) < 0.09) s.vy = 0;
        }
        if (hit > 0.18) this.sounds.bump(Math.min(1, hit / 2));

        const onFloor = s.y >= H - h - 0.5 && s.vy === 0;
        if (onFloor) { s.vx *= 0.92; s.va *= 0.85; s.a *= 0.9; }
        s.rest = onFloor && Math.abs(s.vx) < 0.03 ? s.rest + dt : 0;

        if (s.rest > REST_BEFORE_HOME) {
          s.homing = true;
          s.h0 = t;
          s.hx0 = s.x;
          s.hy0 = s.y;
          s.ha0 = s.a;
        }
      }

      key.style.left = `${s.x}px`;
      key.style.top = `${s.y}px`;
      key.style.rotate = `${s.a}deg`;
      s.raf = requestAnimationFrame(frame);
    };

    s.raf = requestAnimationFrame(frame);
  }

  private dock(key: HTMLElement, s: KeyState): void {
    s.slot.appendChild(key);
    key.classList.remove('is-free');
    for (const prop of ['left', 'top', 'width', 'height', 'rotate'] as const) key.style[prop] = '';
    requestAnimationFrame(() => (key.style.transition = ''));
  }

  private ensureLayer(): HTMLDivElement {
    if (!this.layer) {
      this.layer = document.createElement('div');
      this.layer.setAttribute('aria-hidden', 'true');
      this.layer.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;z-index:90';
      document.body.appendChild(this.layer);
    }
    return this.layer;
  }
}
