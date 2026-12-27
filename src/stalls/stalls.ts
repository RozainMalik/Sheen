import { PLACE, type Stalls } from '../core/types';
import { createChestnut } from './chestnut';
import { createKahwa } from './kahwa';
import { toStall } from './kit';
import { createShawl } from './shawl';

export function createStalls(): Stalls {
  const shawl = createShawl();
  return {
    kahwa: toStall(PLACE.kahwa, createKahwa()),
    chestnut: toStall(PLACE.chestnut, createChestnut()),
    shawl: { ...toStall(PLACE.shawl, shawl), nextColour: () => shawl.nextColour() },
  };
}
