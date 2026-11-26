import * as StoreReview from 'expo-store-review';

import type { Store } from '@/data/store';

/** Último día en que se pidió la reseña (CRE-02). */
export const AJUSTE_RESENA = 'resena_pedida';
const DIA = 86_400_000;

/**
 * Se pide como mucho cada 60 días y nunca en la primera semana de uso (CRE-02). Google y Apple
 * deciden además si enseñan el aviso; la app no sabe si se valoró.
 */
export function debePedirResena({
  ahora,
  primerUso,
  ultima,
}: {
  ahora: number;
  primerUso: number | null;
  ultima: number | null;
}): boolean {
  if (primerUso === null || ahora - primerUso < 7 * DIA) return false;
  return ultima === null || ahora - ultima >= 60 * DIA;
}

/** Tras un logro (objetivo de hoy, hito o APTO). Nunca rompe la pantalla si falla. */
export async function pedirResenaTrasLogro(store: Store, ahora: number = Date.now()) {
  try {
    const [sesiones, intentos, ultima] = await Promise.all([
      store.sessions(),
      store.attempts(),
      store.getSetting(AJUSTE_RESENA),
    ]);
    const fechas = [...sesiones.map((s) => s.creada), ...intentos.map((a) => a.empezado)];
    const primerUso = fechas.length ? Math.min(...fechas) : null;
    if (!debePedirResena({ ahora, primerUso, ultima: ultima ? Number(ultima) : null })) return;
    if (!(await StoreReview.isAvailableAsync())) return;
    await store.setSetting(AJUSTE_RESENA, String(ahora));
    await StoreReview.requestReview();
  } catch {
    // shortcut: sin registro del error; pedir la reseña es opcional. Añadir Sentry si se repite.
  }
}
