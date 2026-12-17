export function imageWidths(intrinsicWidth: number, requestedWidth: number, extra: number[] = []) {
  const candidates = [320, 640, 960, 1280, 1920, requestedWidth, ...extra];
  return [...new Set(candidates.filter((width) => width > 0 && width <= intrinsicWidth))].sort((a, b) => a - b);
}
