import { File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

/**
 * La foto se recorta en cuadrado, se reduce a 256 × 256 y se guarda en JPEG al 70 %: unos 15 KB,
 * nítida hasta en el avatar grande (104 pt × 3 de densidad ≈ 312 px). Así, cuando llegue el
 * ranking, subirla cuesta lo mismo que nada y se guarda tal cual.
 */
const LADO = 256;
const CALIDAD = 0.7;

export type Origen = 'galeria' | 'camara';
export type ResultadoFoto =
  { ok: true; archivo: string } | { ok: false; motivo: 'permiso' | 'cancelada' };

export async function elegirFoto(origen: Origen, anterior: string): Promise<ResultadoFoto> {
  // La galería usa el selector del sistema, que no pide permiso para leer las fotos.
  if (origen === 'camara' && !(await ImagePicker.requestCameraPermissionsAsync()).granted)
    return { ok: false, motivo: 'permiso' };
  const opciones: ImagePicker.ImagePickerOptions = {
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 1,
  };
  const r =
    origen === 'camara'
      ? await ImagePicker.launchCameraAsync(opciones)
      : await ImagePicker.launchImageLibraryAsync(opciones);
  const elegida = r.assets?.[0];
  if (r.canceled || !elegida) return { ok: false, motivo: 'cancelada' };

  // Se decodifica ya reducida (no carga los 12 MP en memoria) y se guarda pequeña.
  const imagen = await ImageManipulator.manipulate(elegida.uri, { maxWidth: LADO * 2 })
    .resize({ width: LADO, height: LADO })
    .renderAsync();
  const guardada = await imagen.saveAsync({ compress: CALIDAD, format: SaveFormat.JPEG });

  // Nombre nuevo en cada cambio: la caché de imágenes no enseña la foto vieja.
  const archivo = `perfil-${Date.now()}.jpg`;
  await new File(guardada.uri).move(new File(Paths.document, archivo));
  borrarFoto(anterior);
  return { ok: true, archivo };
}

/** Ruta para pintar la foto guardada, o null si no hay (o se borró, o es otro móvil). */
export function rutaFoto(archivo: string): string | null {
  if (!archivo) return null;
  const f = new File(Paths.document, archivo);
  return f.exists ? f.uri : null;
}

export function borrarFoto(archivo: string): void {
  if (!archivo) return;
  const f = new File(Paths.document, archivo);
  if (f.exists) f.delete();
}
