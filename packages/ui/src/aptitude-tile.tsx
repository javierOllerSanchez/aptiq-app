import { tokens } from '@aptiq/tokens';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { withAlpha } from './color';
import { easeOut } from './motion';

import { Icon } from './icon';
import { PressScale } from './press-scale';
import { LevelBubbles } from './progress';
import { Text } from './text';

const { aptitude, color, border, radius, size, spacing, motion, opacity } = tokens;

export type AptitudeId = keyof typeof aptitude;

/**
 * Símbolos propios (prototipo inicio-aptitudes, 2026-12-17), construidos como el logotipo: trazo
 * grueso redondeado, burbujas y rectas, y una sola pieza «marcada» (rellena). Caja de 64.
 */
const SIMBOLOS: Record<AptitudeId, { trazo: string; marca: string }> = {
  numerica: {
    trazo: 'M50 10L14 54M37 46a9 9 0 1 0 18 0a9 9 0 1 0-18 0',
    marca: 'M9 18a9 9 0 1 0 18 0a9 9 0 1 0-18 0',
  },
  verbal: {
    trazo: 'M3 40a11 11 0 1 0 22 0a11 11 0 1 0-22 0M25 29v22M39 10v41',
    marca: 'M39 40a11 11 0 1 0 22 0a11 11 0 1 0-22 0',
  },
  atencion: {
    trazo: 'M5 32Q32 4 59 32Q32 60 5 32Z',
    marca: 'M23 32a9 9 0 1 0 18 0a9 9 0 1 0-18 0',
  },
  abstracta: {
    trazo: 'M8 18a10 10 0 1 0 20 0a10 10 0 1 0-20 0M46 8L56.5 27h-21ZM8.5 36.5h19v19h-19Z',
    marca: 'M36 46a10 10 0 1 0 20 0a10 10 0 1 0-20 0',
  },
  espacial: { trazo: 'M32 8L53 20V44L32 56L11 44V20ZM32 32V56', marca: 'M32 8L53 20L32 32L11 20Z' },
};
// Grosor del trazo en la caja de 64: el mismo peso relativo que el logotipo.
const TRAZO = 5.5;

function Simbolo({ id, locked }: { id: AptitudeId; locked: boolean }) {
  const { deep } = aptitude[id];
  return (
    <Svg
      width={size.tileSymbol}
      height={size.tileSymbol}
      viewBox="0 0 64 64"
      opacity={locked ? opacity.aptitudeSymbolLocked : opacity.aptitudeSymbol}
      style={styles.simbolo}
    >
      <Path
        d={SIMBOLOS[id].marca}
        fill={deep}
        stroke={deep}
        strokeWidth={TRAZO}
        strokeLinejoin="round"
      />
      <Path
        d={SIMBOLOS[id].trazo}
        fill="none"
        stroke={deep}
        strokeWidth={TRAZO}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/**
 * Casilla de aptitud de Inicio (prototipos inicio-v2 e inicio-aptitudes): papel del color de la
 * aptitud con su símbolo grande en la esquina, nombre, acierto en mono y, con Premium, el nivel en
 * burbujas. La aptitud a reforzar lleva el acierto, la barra y una señal de aviso en rojo; las de Premium,
 * candado y sin papel de color.
 */
export function AptitudeTile({
  aptitud,
  label,
  acierto,
  fraccion = null,
  nivel,
  weak = false,
  locked = false,
  onPress,
}: {
  aptitud: AptitudeId;
  label: string;
  /** «64 %», o null si aún no hay respuestas. */
  acierto: string | null;
  /** Acierto 0–1 para la barra; null sin respuestas. */
  fraccion?: number | null;
  /** Nivel 1–5 redondeado; null si no se muestra (plan gratuito o sin datos). */
  nivel: number | null;
  weak?: boolean;
  locked?: boolean;
  onPress: () => void;
}) {
  const a11y = locked
    ? `${label}, incluido en Premium`
    : [
        label,
        acierto ? `${acierto} de acierto` : 'sin empezar',
        nivel !== null ? `nivel ${nivel} de 5` : null,
        weak ? 'a reforzar' : null,
      ]
        .filter(Boolean)
        .join(', ');
  return (
    <PressScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      style={[
        styles.casilla,
        locked
          ? { borderColor: withAlpha(aptitude[aptitud].deep, opacity.aptitudeBorderLocked) }
          : {
              backgroundColor: aptitude[aptitud].tint,
              borderColor: withAlpha(aptitude[aptitud].deep, opacity.aptitudeBorder),
            },
      ]}
    >
      <Simbolo id={aptitud} locked={locked} />
      <View style={styles.cabecera}>
        <Text variant="bodyStrong" style={styles.flex}>
          {label}
        </Text>
        {!locked && acierto !== null && (
          <Text variant="formula" color="ink">
            {acierto}
          </Text>
        )}
        {/* A reforzar: señal en la esquina; el lector de pantalla lo dice en la etiqueta. */}
        {weak && !locked && <Icon name="alert" size={size.chevron} color="sealText" />}
      </View>
      {locked ? (
        <View style={styles.candado}>
          <Icon name="lock" size={size.chevron} color="graphiteStrong" />
          <Text variant="label" color="graphiteStrong">
            Premium
          </Text>
        </View>
      ) : (
        <View style={styles.pie}>
          {nivel !== null && (
            <LevelBubbles level={nivel} max={5} tono={aptitude[aptitud].deep} pequenas />
          )}
          {fraccion !== null ? (
            <Barra fraccion={fraccion} weak={weak} tono={aptitude[aptitud].deep} />
          ) : (
            <Text variant="caption" color="graphite">
              Sin empezar
            </Text>
          )}
        </View>
      )}
    </PressScale>
  );
}

/** Barra de acierto: crece al aparecer (250 ms, guía §8). */
function Barra({ fraccion, weak, tono }: { fraccion: number; weak: boolean; tono: string }) {
  const w = useSharedValue(0);
  useEffect(() => {
    w.value = withDelay(
      motion.durationBase,
      withTiming(Math.max(0, Math.min(1, fraccion)) * 100, {
        duration: motion.durationSlow,
        easing: easeOut,
      }),
    );
  }, [fraccion, w]);
  const anim = useAnimatedStyle(() => ({ width: `${w.value}%` }));
  return (
    <View style={[styles.pista, { backgroundColor: withAlpha(tono, opacity.aptitudeTrack) }]}>
      <Animated.View
        style={[styles.relleno, { backgroundColor: weak ? color.seal : tono }, anim]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  pie: { gap: spacing.s },
  // La barra se detiene antes del símbolo para no montarse con él.
  pista: {
    height: size.bar,
    marginRight: size.tileSymbol - spacing.s - spacing.l,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  relleno: { height: '100%', borderRadius: radius.pill },
  // Asoma por la esquina sin recortarse: se sigue reconociendo.
  simbolo: { position: 'absolute', right: -spacing.s, bottom: -spacing.s },
  flex: { flex: 1 },
  casilla: {
    flex: 1,
    minHeight: size.tileMin,
    padding: spacing.l,
    gap: spacing.m,
    justifyContent: 'space-between',
    borderRadius: radius.card - spacing.xs,
    borderWidth: border.hairline,
    overflow: 'hidden',
  },
  cabecera: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.s },
  // Píldora de papel: se lee sobre el símbolo.
  candado: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.xs,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.s,
    borderRadius: radius.pill,
    backgroundColor: color.paperCard,
  },
});
