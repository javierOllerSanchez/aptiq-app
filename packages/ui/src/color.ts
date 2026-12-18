/** «#121316» + 0.12 → «rgba(18,19,22,0.12)», para usar los colores de tokens con transparencia. */
export function withAlpha(hex: string, alpha: number) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${alpha})`;
}

/** Color resultante de pintar `b` con opacidad `t` encima de `a` (p. ej. el velo de una ventana sobre el papel). */
export function mezcla(a: string, b: string, t: number) {
  const [x, y] = [a, b].map((h) => parseInt(h.slice(1), 16));
  const c = (sh: number) => Math.round(((x! >> sh) & 255) * (1 - t) + ((y! >> sh) & 255) * t);
  return `rgb(${c(16)},${c(8)},${c(0)})`;
}
