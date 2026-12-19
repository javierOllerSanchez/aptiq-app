import type { Store } from '@/data/store';

/**
 * Perfil público (para el ranking futuro). Nombre y usuario van en los ajustes, que ya se
 * sincronizan con la tabla `ajuste`: dos filas de texto por persona, sin tabla nueva.
 * La foto propia NO sube al servidor todavía: es un archivo pequeño en el móvil
 * (ver `foto.ts` y docs/decisiones.md, 2026-12-19).
 */
export const AJUSTE_NOMBRE = 'perfil_nombre';
export const AJUSTE_USUARIO = 'perfil_usuario';
/** Nombre del archivo de la foto propia en el móvil; vacío = la de la oposición. */
export const AJUSTE_FOTO = 'perfil_foto';

export const NOMBRE_MAX = 40;
export const USUARIO_MIN = 3;
export const USUARIO_MAX = 20;

export type Perfil = { nombre: string; usuario: string; foto: string };

export async function leerPerfil(store: Store): Promise<Perfil> {
  const [nombre, usuario, foto] = await Promise.all(
    [AJUSTE_NOMBRE, AJUSTE_USUARIO, AJUSTE_FOTO].map((k) => store.getSetting(k)),
  );
  return { nombre: nombre ?? '', usuario: usuario ?? '', foto: foto ?? '' };
}

/** Nombre limpio: sin espacios de sobra y con el máximo de caracteres. */
export function limpiarNombre(texto: string): string {
  return texto.replace(/\s+/g, ' ').trim().slice(0, NOMBRE_MAX);
}

/** Usuario en minúsculas, sin «@», solo letras sin tilde, números y «_». */
export function limpiarUsuario(texto: string): string {
  return texto
    .toLowerCase()
    .replace(/^@+/, '')
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, USUARIO_MAX);
}

/** Error que se enseña bajo el campo, o null si vale (vacío también vale: es opcional). */
export function errorUsuario(usuario: string): string | null {
  if (usuario === '' || usuario.length >= USUARIO_MIN) return null;
  return `Mínimo ${USUARIO_MIN} caracteres.`;
}

/** Guarda solo lo que cambió, para no subir filas iguales en la sincronización. */
export async function guardarPerfil(store: Store, antes: Perfil, ahora: Perfil): Promise<void> {
  const cambios: [string, string][] = [
    [AJUSTE_NOMBRE, limpiarNombre(ahora.nombre)],
    [AJUSTE_USUARIO, limpiarUsuario(ahora.usuario)],
    [AJUSTE_FOTO, ahora.foto],
  ];
  const previos = [antes.nombre, antes.usuario, antes.foto];
  for (const [i, [clave, valor]] of cambios.entries()) {
    if (valor !== previos[i]) await store.setSetting(clave, valor);
  }
}
