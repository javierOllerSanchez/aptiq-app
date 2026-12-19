import type { Store } from '@/data/store';

/** Código de invitación que escribió la persona (CRE-03). Se guarda aunque aún no tenga cuenta. */
export const AJUSTE_INVITACION = 'invitacion';
/** Último estado que dio el servidor para ese código. */
export const AJUSTE_INVITACION_ESTADO = 'invitacion_estado';

/** Compañeros que empezaron con tu código (último dato del servidor), para los logros. */
export const AJUSTE_COMPANEROS = 'invitacion_companeros';
/** «1» cuando ya compartiste tu código alguna vez: quita el punto rojo de invitar. */
export const AJUSTE_COMPARTIDA = 'invitacion_compartida';
/** «1» cuando ya salió la ventana para invitar (una sola vez). */
export const AJUSTE_OFRECIDA = 'invitacion_ofrecida';

/** ¿Lleva punto rojo el icono de invitar? Mientras no hayas invitado ni compartido nada. */
export async function faltaInvitar(store: Store): Promise<boolean> {
  const [c, n] = await Promise.all([
    store.getSetting(AJUSTE_COMPARTIDA),
    store.getSetting(AJUSTE_COMPANEROS),
  ]);
  return c !== '1' && !(Number(n) > 0);
}

export type EstadoInvitacion = 'no_existe' | 'propio' | 'otro' | 'pendiente' | 'premiada' | 'tope';

const ESTADOS: readonly string[] = ['no_existe', 'propio', 'otro', 'pendiente', 'premiada', 'tope'];
export const esEstado = (v: unknown): v is EstadoInvitacion =>
  typeof v === 'string' && ESTADOS.includes(v);

/** Solo «pendiente» se vuelve a preguntar; el resto ya no cambia con el mismo código. */
export const sigueAbierta = (e: EstadoInvitacion | null) => e === null || e === 'pendiente';

/** Textos para cada estado. Sin cuenta, el código espera a que la persona la cree. */
export function textoEstado(e: EstadoInvitacion, conCuenta: boolean): string {
  switch (e) {
    case 'pendiente':
      return conCuenta
        ? 'Tu día de Premium llega al terminar tu primera Sesión de hoy.'
        : 'Guarda tu progreso con tu correo para recibir tu día de Premium.';
    case 'premiada':
      return 'Conseguido: 1 día de Premium para ti y para quien te invitó.';
    case 'tope':
      return 'Ya tienes los 7 días de regalo de este año.';
    case 'no_existe':
      return 'Ese código no existe. Revísalo.';
    case 'propio':
      return 'Ese es tu código. Compártelo con quien quieras invitar.';
    case 'otro':
      return 'Ya usaste otro código de invitación.';
  }
}

// Sin 0, O, 1 ni I, igual que en el servidor.
const CODIGO = /^APTIQ-[A-HJ-NP-Z2-9]{4}$/;

/** «7kq2», «aptiq 7kq2» o «APTIQ-7KQ2» → «APTIQ-7KQ2»; null si no puede ser un código. */
export function normalizarCodigo(texto: string): string | null {
  const limpio = texto.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const codigo = `APTIQ-${limpio.startsWith('APTIQ') ? limpio.slice(5) : limpio}`;
  return CODIGO.test(codigo) ? codigo : null;
}

export function mensajeInvitacion(codigo: string, web: string | null): string {
  const texto = `Preparo los psicotécnicos de la Guardia Civil con Aptiq. Usa mi código ${codigo} al empezar y los dos tenemos 1 día de Premium.`;
  return web ? `${texto} ${web}` : texto;
}

export async function estadoGuardado(store: Store): Promise<EstadoInvitacion | null> {
  const v = await store.getSetting(AJUSTE_INVITACION_ESTADO);
  return esEstado(v) ? v : null;
}

/** Guarda un código nuevo; el estado anterior era de otro código y se olvida. */
export async function guardarCodigo(store: Store, codigo: string, estado: EstadoInvitacion | null) {
  await store.setSetting(AJUSTE_INVITACION, codigo);
  await store.setSetting(AJUSTE_INVITACION_ESTADO, estado ?? '');
}

/**
 * Con cuenta y tras sincronizar: pregunta al servidor por el código guardado mientras siga abierto.
 * Sin red o con error, se queda como estaba y se reintenta en la siguiente sincronización.
 */
export async function comprobarInvitacion(
  store: Store,
  usar: (codigo: string) => Promise<{ ok: true; estado: EstadoInvitacion } | { ok: false }>,
): Promise<EstadoInvitacion | null> {
  const codigo = await store.getSetting(AJUSTE_INVITACION);
  const antes = await estadoGuardado(store);
  if (!codigo || !sigueAbierta(antes)) return antes;
  const r = await usar(codigo);
  if (!r.ok) return antes;
  await store.setSetting(AJUSTE_INVITACION_ESTADO, r.estado);
  return r.estado;
}
