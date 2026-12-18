import { tokens } from '@aptiq/tokens';
import { useEffect, useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { ClipPath, Defs, Ellipse, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { easeOut } from './motion';

const { color, motion, opacity, size, border } = tokens;

/** Llama de la racha (prototipo `racha.html`, 2026-12-18): cuerpo con lengua lateral y núcleo de tinta. */
const VISTA = { ancho: 32, alto: 40 };
const CUERPO =
  'M16 2.5C17.6 9 27.5 14.5 27.5 25.2C27.5 32.6 22.3 38 16 38C9.7 38 4.5 32.6 4.5 25.2C4.5 19.4 7.6 15.3 10.4 11.6C10.9 15.6 12.6 18.4 15 19C14.2 13.4 14.1 7.6 16 2.5Z';
const NUCLEO =
  'M16 21.5C17.6 25.6 20.8 28.4 20.8 32C20.8 34.9 18.6 36.6 16 36.6C13.4 36.6 11.2 34.9 11.2 32C11.2 29.3 12.8 27.4 14.1 26.2C14.3 27.9 15 28.9 15.9 29.1C15.4 26.6 15.4 24 16 21.5Z';
/** Longitud del contorno en unidades de la vista (medida con getTotalLength). */
const LARGO = 105.3;
/** Trazo en unidades de la vista: a tamaño de cabecera mide `border.default` (1,5 px). */
const TRAZO = (border.default * VISTA.ancho) / size.flameChip;
/** Proporción alto / ancho de la llama. */
export const LLAMA_ALTO = VISTA.alto / VISTA.ancho;

const muelle = { duration: motion.spring, dampingRatio: motion.springDamping };
const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedRect = Animated.createAnimatedComponent(Rect);

/**
 * Llama de la racha. `apagada`: hoy aún no has practicado (solo contorno discontinuo en grafito).
 * Al cambiar `enciende`, se enciende: el contorno se traza, el subrayador sube y el núcleo brota.
 * `viva`: arde en reposo (solo en la ventana de la racha, que se ve una vez al día) con un brillo
 * suave detrás. Con «reducir movimiento», todo aparece ya en su sitio y quieta.
 */
export function Llama({
  ancho,
  apagada = false,
  enciende = 0,
  viva = false,
}: {
  ancho: number;
  apagada?: boolean;
  enciende?: number;
  viva?: boolean;
}) {
  const reduce = useReducedMotion();
  const id = useId().replace(/:/g, '');
  const alto = ancho * LLAMA_ALTO;
  const trazo = useSharedValue(1);
  const fuego = useSharedValue(1);
  const nucleo = useSharedValue(1);
  const arde = useSharedValue(0);
  const late = useSharedValue(0);

  useEffect(() => {
    if (!enciende || reduce) return;
    trazo.set(0);
    fuego.set(0);
    nucleo.set(0);
    trazo.set(withTiming(1, { duration: motion.flameDraw, easing: easeOut }));
    fuego.set(
      withDelay(
        motion.flameDraw * 0.6,
        withTiming(1, { duration: motion.flameFill, easing: easeOut }),
      ),
    );
    nucleo.set(withDelay(motion.flameDraw + motion.stagger, withSpring(1, muelle)));
  }, [enciende, reduce, trazo, fuego, nucleo]);

  useEffect(() => {
    if (!viva || reduce) {
      arde.set(0);
      late.set(0);
      return;
    }
    // Dos ritmos que no coinciden: el fuego nunca se repite igual a la vista.
    arde.set(withRepeat(withTiming(1, { duration: motion.flameIdle, easing: Easing.linear }), -1));
    late.set(
      withRepeat(withTiming(1, { duration: motion.flameCoreIdle, easing: Easing.linear }), -1),
    );
  }, [viva, reduce, arde, late]);

  const borde = useAnimatedProps(() => ({
    strokeDashoffset: apagada ? 0 : LARGO * (1 - trazo.get()),
  }));
  const relleno = useAnimatedProps(() => ({ y: VISTA.alto * (1 - fuego.get()) }));
  const cuerpo = useAnimatedStyle(() => {
    const a = arde.get();
    const k = [0, 0.2, 0.45, 0.7, 0.85, 1];
    return {
      transform: [
        { scaleX: interpolate(a, k, [1, 0.985, 1.015, 0.99, 1.01, 1]) },
        { scaleY: interpolate(a, k, [1, 1.035, 0.985, 1.025, 0.995, 1]) },
        { skewX: `${interpolate(a, k, [0, -2.5, 1.5, 2.5, -1, 0])}deg` },
      ],
    };
  });
  const lengua = useAnimatedStyle(() => {
    const b = late.get();
    const k = [0, 0.25, 0.5, 0.75, 1];
    return {
      opacity: nucleo.get() > 0 ? 1 : 0,
      transform: [
        { scale: 0.5 + 0.5 * nucleo.get() },
        { scaleX: interpolate(b, k, [1, 0.9, 1.06, 0.94, 1]) },
        { scaleY: interpolate(b, k, [1, 1.14, 0.92, 1.1, 1]) },
        { skewX: `${interpolate(b, k, [0, 5, -2, -5, 0])}deg` },
      ],
    };
  });
  const halo = useAnimatedStyle(() => ({
    opacity: interpolate(
      Math.sin(arde.get() * Math.PI * 2),
      [-1, 1],
      [opacity.flameGlowLow, opacity.flameGlowHigh],
    ),
  }));

  const vista = `0 0 ${VISTA.ancho} ${VISTA.alto}`;
  return (
    <View
      style={{ width: ancho, height: alto }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {viva && !apagada && (
        <Animated.View
          style={[
            styles.halo,
            { width: ancho * 1.8, height: alto * 1.5, left: -ancho * 0.4, top: -alto * 0.2 },
            halo,
          ]}
        >
          <Svg width="100%" height="100%">
            <Defs>
              <RadialGradient id={`halo${id}`} cx="50%" cy="55%" rx="50%" ry="50%">
                <Stop offset="0" stopColor={color.highlighter} stopOpacity={1} />
                <Stop offset="1" stopColor={color.highlighter} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Ellipse cx="50%" cy="55%" rx="50%" ry="45%" fill={`url(#halo${id})`} />
          </Svg>
        </Animated.View>
      )}
      <Animated.View style={[StyleSheet.absoluteFill, styles.base, cuerpo]}>
        <Svg width={ancho} height={alto} viewBox={vista}>
          <Defs>
            <ClipPath id={`fuego${id}`}>
              <AnimatedRect x={0} width={VISTA.ancho} height={VISTA.alto} animatedProps={relleno} />
            </ClipPath>
          </Defs>
          {!apagada && <Path d={CUERPO} fill={color.highlighter} clipPath={`url(#fuego${id})`} />}
          <AnimatedPath
            d={CUERPO}
            fill="none"
            stroke={apagada ? color.graphite : color.ink}
            strokeWidth={TRAZO}
            strokeLinejoin="round"
            strokeLinecap="round"
            strokeDasharray={apagada ? [size.flameDash, size.flameDash] : [LARGO, LARGO]}
            animatedProps={borde}
          />
        </Svg>
        {!apagada && (
          <Animated.View style={[StyleSheet.absoluteFill, styles.nucleo, lengua]}>
            <Svg width={ancho} height={alto} viewBox={vista}>
              <Path d={NUCLEO} fill={color.ink} />
            </Svg>
          </Animated.View>
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  halo: { position: 'absolute' },
  // Base fija: el fuego se mueve desde abajo.
  base: { transformOrigin: '50% 100%' },
  nucleo: { transformOrigin: '50% 92%' },
});
