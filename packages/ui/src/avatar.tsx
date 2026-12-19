import { tokens } from '@aptiq/tokens';
import { Image } from 'expo-image';
import { View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, Path } from 'react-native-svg';

const { color } = tokens;

/**
 * Elemento de cada oposición sobre el busto (vista 100). Prototipo `cuenta-perfil.html`, opción A,
 * aprobada el 2026-12-19. Solo existe Guardia Civil; las demás se dibujan cuando lleguen.
 */
const OPOSICION = {
  'guardia-civil': () => (
    <>
      {/* Tricornio: ala trasera, copa y visera de charol; el escudo, en amarillo. */}
      <Path d="M28 27L31 9Q50 4 69 9L72 27Z" fill={color.ink} />
      <Path
        d="M35 30C35 19 42 15 50 15S65 19 65 30Z"
        fill={color.ink}
        stroke={color.paperCard}
        strokeWidth={1.6}
      />
      <Path
        d="M26 27Q50 37 74 27L73 32Q50 43 27 32Z"
        fill={color.ink}
        stroke={color.paperCard}
        strokeWidth={1.2}
      />
      <Path d="M47 19h6v5l-3 2-3-2z" fill={color.highlighter} />
      <Path
        d="M40 66L50 76L60 66"
        fill="none"
        stroke={color.ink}
        strokeWidth={3}
        strokeLinejoin="round"
      />
    </>
  ),
} as const;

export type AvatarOposicion = keyof typeof OPOSICION;

/**
 * Foto de perfil: la propia si la hay (`foto`, archivo local) o el busto de la oposición, plano,
 * sobre un círculo grafito. Decorativa: quien la usa pone la etiqueta.
 */
export function Avatar({
  size,
  oposicion = 'guardia-civil',
  foto,
}: {
  size: number;
  oposicion?: AvatarOposicion;
  foto?: string | null;
}) {
  const marco = { width: size, height: size, borderRadius: size / 2, overflow: 'hidden' as const };
  if (foto) return <Image source={{ uri: foto }} style={marco} accessible={false} />;
  return (
    <View style={marco} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Defs>
          <ClipPath id="avatar">
            <Circle cx={50} cy={50} r={50} />
          </ClipPath>
        </Defs>
        <Circle cx={50} cy={50} r={50} fill={color.graphite} />
        <G clipPath="url(#avatar)" fill={color.paperCard}>
          <Circle cx={50} cy={41} r={16} />
          <Path d="M18 100C18 76 32 62 50 62S82 76 82 100Z" />
        </G>
        {OPOSICION[oposicion]()}
      </Svg>
    </View>
  );
}
