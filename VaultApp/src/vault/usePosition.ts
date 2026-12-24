import { useEffect } from 'react';
import { usePosition, watchPosition } from '../emergency/position';

/** The phone's position while this screen is there. */
export function useWhereIAm() {
  useEffect(watchPosition, []);
  return usePosition();
}
