import type { Store } from '@/data/store';
import { historyRows } from '@/history/rows';
import { AJUSTE_COMPANEROS } from '@/invitaciones/invitaciones';
import { loadProgress } from '@/progress/data';
import { AJUSTE_HITOS, type Hito, hitos, hitosNuevos } from '@/progress/hitos';

/** Los logros con su avance, calculados con lo guardado. No apunta nada. */
export async function leerLogros(
  store: Store,
): Promise<{ lista: Hito[]; vistos: string[] | null }> {
  const [s, a, p, raw, companeros] = await Promise.all([
    store.sessions(),
    store.attempts(),
    loadProgress(store),
    store.getSetting(AJUSTE_HITOS),
    store.getSetting(AJUSTE_COMPANEROS),
  ]);
  const vistos = raw === null ? null : (JSON.parse(raw) as string[]);
  const simulacros = historyRows(s, a).simulacros;
  const notas = simulacros.flatMap((x) => (x.nota ? [x.nota] : []));
  const lista = hitos({
    simulacros: simulacros.length,
    minimoAlcanzado: notas.some((n) => n.supera),
    mejorNota: notas.length ? Math.max(...notas.map((n) => n.puntos)) : null,
    notaMinima: notas[0]?.minima ?? null,
    diasPractica: p.diasPractica,
    totalRespondidas: p.totalRespondidas,
    mejorNivel: Math.max(0, ...p.semanas.flatMap((x) => Object.values(x.porAptitud))),
    invitados: Number(companeros) || 0,
    vistos: vistos ?? [],
  });
  return { lista, vistos };
}

/**
 * Apunta los logros conseguidos y devuelve los nuevos, para celebrarlos. La primera vez (sin
 * ajuste) se apuntan los que ya había sin celebrar: nada de avalancha al actualizar.
 */
export async function comprobarLogros(store: Store): Promise<Hito[]> {
  const { lista, vistos } = await leerLogros(store);
  const conseguidos = lista.filter((h) => h.conseguido).map((h) => h.id);
  const todos = [...new Set([...(vistos ?? []), ...conseguidos])];
  if (vistos === null) {
    await store.setSetting(AJUSTE_HITOS, JSON.stringify(todos));
    return [];
  }
  const nuevos = hitosNuevos(lista, vistos);
  if (nuevos.length) await store.setSetting(AJUSTE_HITOS, JSON.stringify(todos));
  return nuevos;
}
