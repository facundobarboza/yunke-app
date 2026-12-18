import { useWindowDimensions } from 'react-native';

// Width-based breakpoints for the web layout (also valid on tablets).
export const WEB_MAX_WIDTH = 1200;

export function useBreakpoint() {
  const { width } = useWindowDimensions();
  const isCompact = width < 768;
  const isWide = width >= 1100;
  const gutter = isCompact ? 16 : 32;
  // Usable width inside the centered, max-width container
  const contentWidth = Math.min(width, WEB_MAX_WIDTH) - gutter * 2;
  return { width, isCompact, isWide, gutter, contentWidth };
}

// Width of one item in a wrapping row of `columns` items separated by `gap`.
export function columnWidth(contentWidth: number, columns: number, gap: number) {
  return Math.floor((contentWidth - gap * (columns - 1)) / columns);
}
