// Contact sheet of every house in the lane, at 1 to 1.
import { rng } from '../src/paint/brush';
import { INK, mix } from '../src/paint/palette';
import { drawHouse, houseHeight, type HouseOpts } from '../src/scene/house';

const c = (document.getElementById('v') as HTMLCanvasElement).getContext('2d')!;
const S = 1.5;
const show = (x: number, y: number, w: number, seed: number, o: HouseOpts) => {
  c.save();
  c.translate(x, y - (houseHeight(o.storeys) - 6) * S);
  c.scale(S, S);
  drawHouse(c, rng(seed), w, o);
  c.restore();
};
show(0, 640, 290, 5, { wall: INK.brick, bays: 3, storeys: 2, plan: ['bbw', 'pDw'], hang: 'chillies' });
show(430, 640, 240, 9, { wall: INK.plaster, timber: INK.walnutDark, bays: 2, storeys: 2, plan: ['w.p', 's'], roof: 'gable', braced: true });
show(800, 640, 330, 12, { wall: mix(INK.clay, INK.ochre, 0.28), bays: 3, storeys: 2, plan: ['w.T.', 'pGw'] });
show(1290, 800, 250, 14, { wall: INK.brick, bays: 2, storeys: 3, plan: ['bb', 'w.c', 'Dw'], hang: 'rug' });
document.title = 'ready';
