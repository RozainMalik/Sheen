/** Thrown snowballs and the soft puffs they end in. */
import { Container, Sprite, type Texture } from 'pixi.js';
import { GROUND, type Actor, type Pt } from '../core/types';
import { curve, oval, paint, pencil, wash } from '../paint/brush';
import { INK, mix } from '../paint/palette';

const GRAVITY = 620;
const CHEST = GROUND - 78;

interface Flying { sprite: Sprite; from: Actor; to: Actor; vx: number; vy: number; low: boolean; done: (hit: boolean) => void }
interface Bit { sprite: Sprite; vx: number; vy: number; age: number; life: number; size: number; grow: number; alpha: number }

export class Snowballs {
  readonly view = new Container();
  private flying: Flying[] = [];
  private readonly bits: Bit[];
  private next = 0;
  private readonly ballTex: Texture;
  private readonly clouds: Texture[];
  private readonly crumbs: Texture[];

  constructor(private readonly chance: () => number) {
    this.ballTex = paint(16, 16, 780, (c, r) => {
      wash(c, r, oval(8, 8, 5.6, 5.2, 12), INK.snow, { loose: 0.7, wet: 0.5, shade: 'left' });
      pencil(c, r, oval(8, 8, 5.4, 5, 12).slice(3, 9), { width: 0.9, alpha: 0.4, loose: 0.3 });
    });
    // One ragged shape inside another; separate dabs would look like soap bubbles.
    this.clouds = [0, 1].map((n) => paint(46, 40, 781 + n, (c, r) => {
      for (const [size, body] of [[17, 0.3], [12.5, 0.4], [7.5, 0.5]]) {
        const ragged = Array.from({ length: 11 }, (_, i): Pt => {
          const a = (i / 11) * Math.PI * 2;
          const d = size * (0.78 + r() * 0.42);
          return [23 + Math.cos(a) * d, 20 + Math.sin(a) * d * 0.85];
        });
        wash(c, r, curve(ragged, true, 4), mix(INK.snow, INK.snowShade, 0.12), { loose: 1.4, wet: 0.3, body, noEdge: true });
      }
    }));
    this.crumbs = [0, 1].map((n) => paint(10, 10, 784 + n, (c, r) => {
      wash(c, r, oval(5, 5, 2.4 + n * 0.6, 2.1, 9), mix(INK.snow, INK.snowShade, 0.2), { loose: 0.8, wet: 0.4, noEdge: true });
    }));
    this.bits = Array.from({ length: 40 }, () => {
      const sprite = new Sprite();
      sprite.anchor.set(0.5);
      sprite.visible = false;
      this.view.addChild(sprite);
      return { sprite, vx: 0, vy: 0, age: 0, life: 1, size: 1, grow: 0, alpha: 1 };
    });
  }

  /** One each at most: is there already a ball in the air from this person? */
  inAir(from: Actor): boolean { return this.flying.some((f) => f.from === from); }

  /** Lob a ball at where they are standing now. `high` sails over their head. */
  toss(from: Actor, to: Actor, high: boolean, done: (hit: boolean) => void): void {
    const sprite = new Sprite(this.ballTex);
    const [x, y] = from.hand();
    const time = 0.45 + Math.abs(to.x - x) / 620;
    const aimY = high ? GROUND - 146 : CHEST + (this.chance() - 0.5) * 34;
    const aimX = to.x + (this.chance() - 0.5) * 10;
    sprite.anchor.set(0.5);
    sprite.position.set(x, y);
    this.view.addChild(sprite);
    this.flying.push({ sprite, from, to, vx: (aimX - x) / time, vy: (aimY - y) / time - (GRAVITY * time) / 2, low: !high, done });
  }

  puff(x: number, y: number, big = 1): void {
    for (let i = 0; i < 2; i++) this.bit(this.clouds[i], x + (i - 0.5) * 9 * big, y, (i - 0.5) * 16, -9, 0.95 + i * 0.2, 0.5 * big, 0.75 * big, 0.85);
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI * (0.1 + 0.8 * this.chance());
      const v = 34 + this.chance() * 46;
      this.bit(this.crumbs[i % 2], x, y, Math.cos(a) * v * big, Math.sin(a) * v, 0.7 + this.chance() * 0.3, 0.7 + this.chance() * 0.5, 0, 1);
    }
  }

  update(dt: number): void {
    this.flying = this.flying.filter((f) => {
      const { sprite, to } = f;
      const before = sprite.x;
      sprite.x += f.vx * dt;
      sprite.y += f.vy * dt + (GRAVITY * dt * dt) / 2;
      f.vy += GRAVITY * dt;
      sprite.rotation += f.vx * dt * 0.02;
      const near = Math.sign(f.vx) * 9;
      const crossed = (before + near - to.x) * (sprite.x + near - to.x) <= 0;
      const hit = f.low && crossed && sprite.y > GROUND - 118 && sprite.y < GROUND - 14;
      if (!hit && sprite.y < GROUND) return true;
      this.puff(sprite.x, Math.min(sprite.y, GROUND - 2), hit ? 1 : 0.7);
      sprite.destroy();
      f.done(hit);
      return false;
    });
    for (const b of this.bits) {
      if (!b.sprite.visible) continue;
      b.age += dt;
      const k = b.age / b.life;
      if (k >= 1) { b.sprite.visible = false; continue; }
      b.vx *= Math.exp(-1.8 * dt);
      b.vy += (b.grow ? 14 : 190) * dt;
      b.sprite.x += b.vx * dt;
      b.sprite.y = Math.min(GROUND + 6, b.sprite.y + b.vy * dt);
      b.sprite.scale.set(b.size + b.grow * (1 - (1 - k) * (1 - k)));
      b.sprite.alpha = b.alpha * (1 - k * k);
    }
  }

  clear(): void {
    for (const f of this.flying) f.sprite.destroy();
    this.flying = [];
    for (const b of this.bits) b.sprite.visible = false;
  }

  private bit(tex: Texture, x: number, y: number, vx: number, vy: number, life: number, size: number, grow: number, alpha: number): void {
    const b = this.bits[this.next];
    this.next = (this.next + 1) % this.bits.length;
    b.sprite.texture = tex;
    b.sprite.position.set(x, y);
    b.sprite.scale.set(size);
    b.sprite.rotation = vx;
    b.sprite.visible = true;
    Object.assign(b, { vx, vy, age: 0, life, size, grow, alpha });
  }
}
