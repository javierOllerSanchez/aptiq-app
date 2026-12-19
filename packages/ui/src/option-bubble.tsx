import { tokens } from '@aptiq/tokens';
import * as Haptics from 'expo-haptics';
import { type ReactNode, useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { Icon } from './icon';
import { PressScale } from './press-scale';
import { Text } from './text';

const { color, radius, border, size, spacing, motion } = tokens;

export type OptionState = 'empty' | 'marked' | 'correct' | 'wrong';

// Guía, sección 10: «Opción B, 63, seleccionada».
const stateLabel: Record<OptionState, string> = {
  empty: '',
  marked: ', seleccionada',
  correct: ', correcta',
  wrong: ', incorrecta',
};

const rowBorder: Record<OptionState, number> = {
  empty: border.hairline,
  marked: border.selected,
  correct: border.default,
  wrong: border.default,
};

/**
 * Fila de respuesta con burbuja de hoja de examen (guía, sección 5).
 * Con `figure` es una casilla de la cuadrícula de figuras (prototipo pregunta-figuras): la burbuja
 * arriba y el dibujo debajo; `value` es entonces la descripción que oye el lector de pantalla.
 */
export function OptionBubble({
  letter,
  value,
  state = 'empty',
  onPress,
  figure,
  apagada = false,
}: {
  /** Tras corregir, las opciones que no cuentan se apagan (prototipo pregunta-v2). */
  apagada?: boolean;
  letter: string;
  value: string;
  state?: OptionState;
  onPress?: () => void;
  figure?: ReactNode;
}) {
  const filled = state !== 'empty';
  // Relleno de la burbuja: 150 ms con ease-out marcada. Solo opacidad, así que se mantiene también
  // con «reducir movimiento» (ReduceMotion.Never): la guía permite fundidos.
  const fill = useSharedValue(filled ? 1 : 0);
  useEffect(() => {
    fill.value = withTiming(filled ? 1 : 0, {
      duration: motion.durationFast,
      easing: Easing.bezier(...motion.easingCurve),
      reduceMotion: ReduceMotion.Never,
    });
  }, [filled, fill]);
  const fillStyle = useAnimatedStyle(() => ({ opacity: fill.value }));

  // Fallo (solo en práctica y repaso): un temblor horizontal corto, sin rebote. Con «reducir
  // movimiento», Reanimated lo salta (ReduceMotion.System).
  const shake = useSharedValue(0);
  const pop = useSharedValue(1);
  const apagado = useSharedValue(apagada ? 1 : 0);
  useEffect(() => {
    apagado.value = withTiming(apagada ? 1 : 0, {
      duration: motion.durationBase,
      reduceMotion: ReduceMotion.Never,
    });
  }, [apagada, apagado]);
  const wrongNow = state === 'wrong';
  // Solo al pasar a fallo (al confirmar), no al pintarse ya fallada en el repaso: ahí no informa.
  const antes = useRef(state);
  useEffect(() => {
    const venia = antes.current;
    antes.current = state;
    if (state === 'correct' && venia !== 'correct') {
      // Al confirmar, la correcta da un salto corto; en el repaso ya se pinta correcta y no salta.
      pop.value = withSequence(
        withTiming(motion.optionPop, {
          duration: motion.durationFast,
          easing: Easing.out(Easing.quad),
        }),
        withTiming(1, { duration: motion.durationBase, easing: Easing.out(Easing.quad) }),
      );
    }
    if (!wrongNow || venia === 'wrong') return;
    const t = { duration: motion.durationFast / 3, easing: Easing.linear };
    shake.value = withSequence(
      withTiming(motion.shake, t),
      withTiming(-motion.shake, t),
      withTiming(0, t),
    );
  }, [wrongNow, shake, pop, state]);
  const shakeStyle = useAnimatedStyle(() => ({
    opacity: 1 - apagado.value * (1 - tokens.opacity.optionDimmed),
    transform: [{ translateX: shake.value }, { scale: pop.value }],
  }));

  const press = onPress
    ? () => {
        if (state !== 'marked') Haptics.selectionAsync().catch(() => {});
        onPress();
      }
    : undefined;

  const wrong = state === 'wrong';
  // Mismo hueco interior con cualquier grosor de borde: el contenido no salta al marcar.
  const paddingHorizontal = spacing.l + border.selected - rowBorder[state];

  return (
    <Animated.View style={shakeStyle}>
      <PressScale
        onPress={press}
        disabled={!press}
        accessibilityRole="radio"
        accessibilityState={{ checked: state === 'marked' }}
        accessibilityLabel={`Opción ${letter}, ${value}${stateLabel[state]}`}
        style={[
          styles.row,
          figure ? styles.tile : null,
          rowStyle[state],
          { borderWidth: rowBorder[state], paddingHorizontal },
        ]}
      >
        <View style={[styles.bubble, wrong && styles.bubbleWrong]}>
          {/* Letra en tinta debajo; encima, el relleno con la letra en subrayador (fundido cruzado). */}
          {/* La letra es un gráfico de tamaño fijo, como un icono: la etiqueta accesible ya la incluye. */}
          <Text variant="timer" maxFontSizeMultiplier={1}>
            {letter}
          </Text>
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              styles.center,
              { backgroundColor: wrong ? color.seal : color.ink },
              fillStyle,
            ]}
          >
            {state === 'correct' ? (
              <Icon name="check" color="highlighter" strokeWidth={border.selected * 1.5} />
            ) : wrong ? (
              <Icon name="cross" color="white" strokeWidth={border.selected * 1.5} />
            ) : (
              <Text variant="timer" color="highlighter" maxFontSizeMultiplier={1}>
                {letter}
              </Text>
            )}
          </Animated.View>
        </View>
        {figure ? (
          <View style={styles.figure}>{figure}</View>
        ) : (
          <Text variant="optionValue" weight={state === 'empty' ? 600 : 700} style={styles.value}>
            {value}
          </Text>
        )}
      </PressScale>
    </Animated.View>
  );
}

const rowStyle = StyleSheet.create({
  empty: { backgroundColor: color.paperCard, borderColor: color.line },
  marked: { backgroundColor: color.white, borderColor: color.ink },
  correct: { backgroundColor: color.highlighter, borderColor: color.ink },
  wrong: { backgroundColor: color.paperCard, borderColor: color.seal },
});

const styles = StyleSheet.create({
  row: {
    minHeight: size.optionHeight,
    borderRadius: radius.option,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.m,
  },
  bubble: {
    width: size.bubble,
    height: size.bubble,
    borderRadius: size.bubble / 2,
    borderWidth: border.selected,
    borderColor: color.ink,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: { alignItems: 'center', justifyContent: 'center' },
  bubbleWrong: { borderColor: color.seal },
  value: { flex: 1 },
  tile: {
    flexDirection: 'column',
    alignItems: 'stretch',
    paddingVertical: spacing.m,
    gap: spacing.s,
  },
  figure: { alignItems: 'center' },
});
