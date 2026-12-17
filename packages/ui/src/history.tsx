import { tokens } from '@aptiq/tokens';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';

import { withAlpha } from './color';
import { Text } from './text';

const { color, border, motion, opacity, radius, size, spacing } = tokens;

export interface DiaCalendario {
  dia: string;
  hecho: boolean;
  hoy: boolean;
  futuro: boolean;
}

/**
 * Constancia (Historial v2): semanas de lunes a domingo en burbujas de la hoja de respuestas,
 * rellenas los días con práctica. Aparecen escalonadas con un fundido (también con «reducir
 * movimiento»).
 */
export function ConsistencyCalendar({
  semanas,
  resumen,
}: {
  semanas: DiaCalendario[][];
  /** Lo que dice el lector de pantalla, p. ej. «18 días con práctica en las últimas 5 semanas». */
  resumen: string;
}) {
  return (
    <View style={styles.cal} accessible accessibilityRole="image" accessibilityLabel={resumen}>
      <View style={styles.filaCal}>
        {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((l) => (
          <View key={l} style={styles.celdaCal}>
            <Text variant="label" color="graphite" maxFontSizeMultiplier={1.2}>
              {l}
            </Text>
          </View>
        ))}
      </View>
      {semanas.map((semana, s) => (
        <View key={semana[0]?.dia ?? s} style={styles.filaCal}>
          {semana.map((d, i) => (
            <View key={d.dia} style={styles.celdaCal}>
              <Animated.View
                entering={FadeIn.duration(motion.durationBase)
                  .delay((s * 7 + i) * (motion.stagger / 4))
                  .reduceMotion(ReduceMotion.Never)}
                style={[
                  styles.burbuja,
                  d.hecho && styles.hecha,
                  d.futuro && styles.futura,
                  d.hoy && styles.hoy,
                ]}
              />
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}


const styles = StyleSheet.create({
  centro: { textAlign: 'center' },
  cal: { gap: spacing.s },
  filaCal: { flexDirection: 'row' },
  celdaCal: { flex: 1, alignItems: 'center' },
  burbuja: {
    width: size.weekBubble - spacing.xs,
    height: size.weekBubble - spacing.xs,
    borderRadius: radius.pill,
    borderWidth: border.selected,
    borderColor: withAlpha(color.ink, opacity.emptyBubbleBorder),
  },
  hecha: { backgroundColor: color.ink, borderColor: color.ink },
  futura: { borderStyle: 'dashed', borderColor: withAlpha(color.ink, opacity.pendingTick) },
  hoy: { borderColor: color.ink, outlineColor: color.highlighter, outlineWidth: border.stampGap },
});
