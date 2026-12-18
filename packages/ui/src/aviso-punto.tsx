import { tokens } from '@aptiq/tokens';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

const { color, motion, size, border, radius } = tokens;
const ONDA = 3.2;

/**
 * Punto rojo de aviso (estado: algo pendiente) con dos ondas que salen y se apagan cada
 * `motion.noticeWave`, con pausa entre una y otra (prototipo `cuenta-invitar.html`). Con
 * «reducir movimiento», solo el punto. Decorativo: el aviso lo dice la etiqueta del botón.
 */
export function AvisoPunto() {
  const reduce = useReducedMotion();
  return (
    <View
      style={styles.caja}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {!reduce && <Onda espera={0} />}
      {!reduce && <Onda espera={motion.noticeWave * 0.15} />}
      <View style={styles.punto} />
    </View>
  );
}

function Onda({ espera }: { espera: number }) {
  const k = useSharedValue(0);
  useEffect(() => {
    k.set(
      withDelay(
        espera,
        withRepeat(withTiming(1, { duration: motion.noticeWave, easing: Easing.linear }), -1),
      ),
    );
  }, [k, espera]);
  // La onda dura algo más de la mitad del ciclo; el resto es pausa.
  const anim = useAnimatedStyle(() => {
    const t = Math.min(1, k.get() / 0.55);
    const s = 1 - (1 - t) * (1 - t) * (1 - t);
    return {
      opacity: interpolate(t, [0, 1], [0.7, 0]),
      transform: [{ scale: 1 + (ONDA - 1) * s }],
    };
  });
  return <Animated.View style={[styles.onda, anim]} />;
}

const styles = StyleSheet.create({
  caja: {
    position: 'absolute',
    top: size.touchMin / 2 - size.noticeDot * 1.6,
    right: size.touchMin / 2 - size.noticeDot * 1.6,
    width: size.noticeDot,
    height: size.noticeDot,
  },
  punto: {
    width: size.noticeDot,
    height: size.noticeDot,
    borderRadius: radius.pill,
    backgroundColor: color.seal,
    borderWidth: border.hairline,
    borderColor: color.paperCard,
  },
  onda: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: radius.pill,
    borderWidth: border.default,
    borderColor: color.seal,
  },
});
