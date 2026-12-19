import { tokens } from '@aptiq/tokens';
import { useEffect, useState } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { Button } from './button';
import { withAlpha } from './color';
import { easeOut } from './motion';
import { PressScale } from './press-scale';
import { Text } from './text';

const { color, motion, opacity, radius, size, spacing, border, type } = tokens;
const muelle = { duration: motion.spring, dampingRatio: motion.springDamping };
/** Letras por las que pasa cada casilla antes de quedarse en la suya (sin 0, O, 1 ni I). */
const PASO = ['X', '3', 'M', 'Z'];
const ALTO = type.code.size * 2;

/**
 * Ventana para invitar (prototipo `cuenta-invitar.html`, opción C elegida por el propietario el
 * 2026-12-18): tarjeta de tinta con tu código, que entra letra a letra como un contador. Sale una
 * vez, la primera vez que abres la app sin haber invitado a nadie. Con «reducir movimiento», fundidos.
 */
export function InvitarVentana({
  visible,
  codigo,
  error,
  onCompartir,
  onClose,
}: {
  visible: boolean;
  /** «APTIQ-7KQ2»; null mientras llega. */
  codigo: string | null;
  error?: string | null;
  onCompartir: () => void;
  onClose: () => void;
}) {
  const reduce = useReducedMotion();
  const [montada, setMontada] = useState(visible);
  if (visible && !montada) setMontada(true);
  const p = useSharedValue(0);

  useEffect(() => {
    const fundido = { duration: motion.durationBase, reduceMotion: ReduceMotion.Never };
    if (!visible) {
      p.set(withTiming(0, { ...fundido, easing: easeOut }));
      const t = setTimeout(() => setMontada(false), motion.durationBase);
      return () => clearTimeout(t);
    }
    p.set(reduce ? withTiming(1, fundido) : withSpring(1, muelle));
  }, [visible, reduce, p]);

  const velo = useAnimatedStyle(() => ({ opacity: p.get() }));
  const tarjeta = useAnimatedStyle(() =>
    reduce
      ? { opacity: p.get() }
      : { opacity: Math.min(1, p.get() * 2), transform: [{ scale: 0.92 + 0.08 * p.get() }] },
  );

  if (!montada) return null;
  return (
    <Modal transparent visible animationType="none" statusBarTranslucent onRequestClose={onClose}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.velo, velo]} />
      <View style={styles.centro} pointerEvents="box-none">
        <Animated.View style={[styles.tarjeta, tarjeta]} accessibilityViewIsModal>
          <View
            style={styles.codigo}
            accessible
            accessibilityLabel={
              codigo ? `Tu código: ${codigo.split('').join(' ')}` : 'Cargando tu código'
            }
          >
            {(codigo ?? 'APTIQ-····').split('').map((ch, i) =>
              ch === '-' ? (
                <Text key={i} variant="code" color="paperCard" style={styles.guion}>
                  -
                </Text>
              ) : (
                <Casilla key={`${i}${ch}`} letra={ch} orden={i} rueda={!!codigo && !reduce} />
              ),
            )}
          </View>
          <Text variant="label" style={styles.secundario}>
            Tu código de invitación
          </Text>
          <Text
            variant="screenTitle"
            color="paperCard"
            accessibilityRole="header"
            style={styles.titulo}
          >
            Invita y ganáis los dos
          </Text>
          <Text style={[styles.secundario, styles.centrado]}>
            Cuando tu compañero empiece con tu código, tenéis{' '}
            <Text variant="bodyStrong" color="highlighter">
              1 día de Premium
            </Text>{' '}
            cada uno.
          </Text>
          {error && (
            <Text
              color="paperCard"
              accessibilityLiveRegion="polite"
              accessibilityRole="alert"
              style={styles.centrado}
            >
              {error}
            </Text>
          )}
          <View style={styles.botones}>
            <Button label="Compartir código" onPress={onCompartir} disabled={!codigo} />
            <PressScale
              accessibilityRole="button"
              onPress={onClose}
              style={styles.ahoraNo}
              hitSlop={spacing.s}
            >
              <Text variant="bodyStrong" color="paperCard">
                Ahora no
              </Text>
            </PressScale>
          </View>
          <Text variant="caption" style={styles.secundario}>
            Hasta 7 días de Premium al año.
          </Text>
        </Animated.View>
      </View>
    </Modal>
  );
}

/** Una letra del código: pasa por cuatro letras y se queda en la suya, como un contador. */
function Casilla({ letra, orden, rueda }: { letra: string; orden: number; rueda: boolean }) {
  const k = useSharedValue(rueda ? 0 : 1);
  useEffect(() => {
    if (!rueda) return;
    k.set(
      withDelay(
        motion.durationSlow + orden * motion.stagger * 1.5,
        withTiming(1, { duration: motion.codeRoll, easing: easeOut }),
      ),
    );
  }, [k, orden, rueda]);
  const columna = useAnimatedStyle(() => ({
    transform: [{ translateY: -ALTO * PASO.length * k.get() }],
  }));
  return (
    <View style={styles.casilla}>
      <Animated.View style={columna}>
        {[...PASO, letra].map((x, i) => (
          <Text key={i} variant="code" color="paperCard" style={styles.letra}>
            {x}
          </Text>
        ))}
      </Animated.View>
    </View>
  );
}

const claro = withAlpha(color.paperCard, opacity.onInkSecondary);
const styles = StyleSheet.create({
  velo: { backgroundColor: withAlpha(color.ink, opacity.scrim) },
  centro: { flex: 1, justifyContent: 'center', paddingHorizontal: spacing.xxl },
  tarjeta: {
    alignItems: 'center',
    gap: spacing.m,
    padding: spacing.xl,
    paddingTop: spacing.xxl,
    borderRadius: radius.card,
    backgroundColor: color.ink,
  },
  codigo: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  casilla: {
    width: size.codeSlot,
    height: ALTO,
    overflow: 'hidden',
    borderRadius: radius.button / 2,
    borderWidth: border.default,
    borderColor: withAlpha(color.paperCard, opacity.perforation),
  },
  letra: { height: ALTO, lineHeight: ALTO, textAlign: 'center' },
  guion: { marginHorizontal: spacing.xs / 2 },
  secundario: { color: claro },
  centrado: { textAlign: 'center' },
  titulo: { textAlign: 'center', marginTop: spacing.s },
  botones: { alignSelf: 'stretch', gap: spacing.xs },
  ahoraNo: { minHeight: size.touchMin, alignItems: 'center', justifyContent: 'center' },
});
