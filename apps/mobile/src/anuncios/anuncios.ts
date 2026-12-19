import { anuncio, type Anuncio, type RecompensaAnuncio } from '@aptiq/engine';
import { Platform } from 'react-native';

import type { Store } from '@/data/store';
import { diaLocal } from '@/progress/data';

export type ResultadoAnuncio = 'premio' | 'sin-premio' | 'sin-anuncio';

/** Recompensas conseguidas con anuncios (JSON de `RecompensaAnuncio[]`). */
export const AJUSTE_ANUNCIOS = 'anuncios';

export async function recompensas(store: Store): Promise<RecompensaAnuncio[]> {
  try {
    const r: unknown = JSON.parse((await store.getSetting(AJUSTE_ANUNCIOS)) ?? '[]');
    // Un dato roto no debe saltarse el límite de uno por hora.
    return Array.isArray(r)
      ? r.filter(
          (x): x is RecompensaAnuncio => typeof x?.dia === 'string' && Number.isFinite(x?.en),
        )
      : [];
  } catch {
    return [];
  }
}

export async function estadoAnuncio(
  store: Store,
  premium: boolean,
  ahora: number,
): Promise<Anuncio> {
  return anuncio({ premium, hoy: diaLocal(ahora), ahora, recompensas: await recompensas(store) });
}

/** Apunta la recompensa; solo se guardan las de hoy y ayer (las demás ya no cuentan). */
export async function apuntarRecompensa(store: Store, ahora: number): Promise<void> {
  const ayer = diaLocal(ahora - 86_400_000);
  const lista = (await recompensas(store)).filter((r) => r.dia >= ayer);
  await store.setSetting(
    AJUSTE_ANUNCIOS,
    JSON.stringify([...lista, { dia: diaLocal(ahora), en: ahora }]),
  );
}

/** Módulo nativo de AdMob, cargado solo al usarlo (no existe en la web ni en las pruebas). */
function admob(): typeof import('./admob') | null {
  if (Platform.OS === 'web') return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('./admob') as typeof import('./admob');
  } catch {
    return null;
  }
}

/** Hay un bloque de anuncios configurado en esta versión de la app. */
export const hayAnuncios = (): boolean => admob()?.hayBloque ?? false;

/** `seguir` dice si la pantalla del botón sigue delante cuando el anuncio termina de cargar. */
export const verAnuncio = (seguir: () => boolean): Promise<ResultadoAnuncio> =>
  admob()
    ?.verAnuncio(seguir)
    .catch(() => 'sin-anuncio' as const) ?? Promise.resolve('sin-anuncio');

export const privacidadAnuncios = (): Promise<void> =>
  admob()
    ?.privacidadAnuncios()
    .catch(() => {}) ?? Promise.resolve();
