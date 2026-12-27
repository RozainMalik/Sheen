/** What the evening writes on the snow: footprints, and the track a rolled ball leaves. */
import { Container, Sprite, type Texture } from 'pixi.js';
import { oval, paint, pencil, wash } from '../paint/brush';
import { INK, mix } from '../paint/palette';

interface Mark { sprite: Sprite; age: number; alpha: number }

/** A fixed number of sprites, reused oldest first, each fading slowly. */
export class Marks {
  readonly view = new Container();
  private readonly pool: Mark[];
  private next = 0;

  constructor(textures: Texture[], count: number, private readonly life: number) {
    this.pool = Array.from({ length: count }, (_, i) => {
      const sprite = new Sprite(textures[i % textures.length]);
      sprite.anchor.set(0.5);
      sprite.visible = false;
      this.view.addChild(sprite);
      return { sprite, age: life, alpha: 0 };
    });
  }

  lay(x: number, y: number, alpha: number, sx = 1, sy = 1): void {
    const m = this.pool[this.next];
    this.next = (this.next + 1) % this.pool.length;
    m.sprite.position.set(x, y);
    m.sprite.scale.set(sx, sy);
    m.sprite.visible = true;
    m.age = 0;
    m.alpha = alpha;
  }

  /** Is there already a fresh mark within `near` units of x? */
  has(x: number, near: number): boolean {
    return this.pool.some((m) => m.sprite.visible && m.age < this.life * 0.5 && Math.abs(m.sprite.x - x) < near);
  }

  update(dt: number): void {
    for (const m of this.pool) {
      if (!m.sprite.visible) continue;
      m.age += dt;
      const left = 1 - m.age / this.life;
      if (left <= 0) m.sprite.visible = false;
      else m.sprite.alpha = m.alpha * Math.min(1, left * 1.25);
    }
  }

  clear(): void { for (const m of this.pool) m.sprite.visible = false; }
}

/** Boot prints seen at a low angle, toe to the right. */
export function footprints(): Marks {
  const dent = mix(INK.snowShade, INK.snowDeep, 0.6);
  const tex = [1, 2, 3, 4].map((n) => paint(20, 9, 700 + n, (c, r) => {
    wash(c, r, oval(7, 4.6, 3.1, 2.1, 12), dent, { loose: 0.6, wet: 0.4, noEdge: true });
    wash(c, r, oval(13, 4.4, 4.2, 2.5, 12), dent, { loose: 0.7, wet: 0.4, noEdge: true });
    pencil(c, r, [[9.5, 2.3], [13, 1.8], [16.4, 3]], { width: 0.8, alpha: 0.3, loose: 0.3 });
  }));
  return new Marks(tex, 160, 90);
}

/** The shallow trough left behind a rolling snowball. */
export function tracks(): Marks {
  const tex = [1, 2, 3].map((n) => paint(44, 18, 720 + n, (c, r) => {
    wash(c, r, oval(22, 9, 19, 5.6, 16), mix(INK.snowShade, INK.snow, 0.25), { loose: 1.2, wet: 0.5, body: 0.7, noEdge: true });
    pencil(c, r, [[8, 4.4], [20, 3.4], [34, 4.2]], { width: 0.8, alpha: 0.2, lift: 0.35, loose: 0.5 });
  }));
  return new Marks(tex, 70, 150);
}
