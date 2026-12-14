/**
 * Screen size helpers, so layouts fit small phones (e.g. 320–360 wide, 568–700 tall, or
 * a large font / display size setting) without hiding anything.
 *
 *   narrow  less than 375 wide (or a big font on a phone under 420 wide)
 *   short   less than 700 tall
 *   fit(size, room)  a fixed-size piece (art, QR) shrunk to fit `room`, never enlarged
 */

import { useWindowDimensions } from 'react-native';

export const NARROW_WIDTH = 375;
export const SHORT_HEIGHT = 700;

export function fitSize(size: number, room: number): number {
  return Math.max(0, Math.floor(Math.min(size, room)));
}

export function useScreen() {
  const { width, height, fontScale } = useWindowDimensions();
  const narrow = width < NARROW_WIDTH || (fontScale > 1.15 && width < 420);
  const short = height < SHORT_HEIGHT;
  return { width, height, fontScale, narrow, short, fit: fitSize };
}
