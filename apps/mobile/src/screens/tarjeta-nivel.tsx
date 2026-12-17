import { tokens } from '@aptiq/tokens';
import { Button, CountUp, Text, withAlpha } from '@aptiq/ui';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { useStore } from '@/data/provider';
import { loadProgress } from '@/progress/data';
import { nivelTexto } from '@/screens/level-chart';

/** Avance hacia el nivel entero siguiente: 2,8 → { siguiente: 3, falta: 0,2, fraccion: 0,8 }. */
export function haciaSiguiente(nivel: number) {
  if (nivel >= 5) return null;
  const siguiente = Math.floor(nivel) + 1;
  return { siguiente, falta: siguiente - nivel, fraccion: nivel - Math.floor(nivel) };
}

/** Nivel global de la última semana y si se hizo el test; null mientras se lee. */
export function useNivel() {
  const store = useStore();
  const [datos, setDatos] = useState<{ hayTest: boolean; global: number | null } | null>(null);
  useFocusEffect(
    useCallback(() => {
      Promise.all([store.getSetting('niveles'), loadProgress(store)]).then(([raw, p]) =>
        setDatos({
          hayTest: raw !== null,
          global: p.semanas[p.semanas.length - 1]?.global ?? null,
        }),
      );
    }, [store]),
  );
  return datos;
}

/**
 * Tarjeta «Tu nivel · orientativo» (antes en Inicio, desde el 2026-12-17 en Cuenta): cifra, lo que
 * falta para el nivel siguiente y su barra; sin test o sin datos, la invitación a hacerlo.
 */
export function TarjetaNivel() {
  const datos = useNivel();
  if (!datos) return null;
  const { hayTest, global } = datos;
  const avance = global !== null ? haciaSiguiente(global) : null;
  return (
    <View style={styles.carta}>
      <View style={styles.fila}>
        <Text variant="label" color="graphite">
          Tu nivel · orientativo
        </Text>
        <Text variant="label" color="graphite">
          de 5
        </Text>
      </View>
      {hayTest && global !== null ? (
        <>
          <View
            style={[styles.fila, styles.centrado]}
            accessible
            accessibilityLabel={`Nivel estimado ${nivelTexto(global)} de 5${avance ? `, te faltan ${nivelTexto(avance.falta)} para el nivel ${avance.siguiente}` : ''}`}
          >
            <CountUp value={global} format={nivelTexto} variant="bigNumber" />
            {avance && (
              <Text variant="caption" color="graphiteStrong">
                {nivelTexto(avance.falta)} para el nivel {avance.siguiente}
              </Text>
            )}
          </View>
          <BarraNivel fraccion={avance ? avance.fraccion : 1} />
        </>
      ) : (
        <>
          <Text color="graphiteStrong">
            {hayTest
              ? 'Aún no hay datos suficientes para estimar tu nivel.'
              : 'Haz el test de nivel para saber desde dónde empiezas.'}
          </Text>
          <Button
            label={hayTest ? 'Repetir el test de nivel' : 'Hacer el test de nivel'}
            onPress={() => router.push('/onboarding')}
            variant="secondary"
          />
        </>
      )}
    </View>
  );
}

/** Barra hacia el nivel siguiente: crece al aparecer (250 ms, después de la cifra). */
function BarraNivel({ fraccion }: { fraccion: number }) {
  const w = useSharedValue(0);
  useEffect(() => {
    w.value = withDelay(
      tokens.motion.durationBase,
      withTiming(fraccion * 100, { duration: tokens.motion.durationSlow }),
    );
  }, [fraccion, w]);
  const anim = useAnimatedStyle(() => ({ width: `${w.value}%` }));
  return (
    <View
      style={styles.pista}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Animated.View style={[styles.relleno, anim]} />
    </View>
  );
}

const styles = StyleSheet.create({
  carta: {
    gap: tokens.spacing.m,
    padding: tokens.spacing.xl,
    backgroundColor: tokens.color.paperCard,
    borderRadius: tokens.radius.card,
    borderWidth: tokens.border.hairline,
    borderColor: tokens.color.line,
  },
  fila: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: tokens.spacing.m,
  },
  centrado: { alignItems: 'center' },
  pista: {
    height: tokens.size.bar,
    borderRadius: tokens.radius.pill,
    backgroundColor: withAlpha(tokens.color.ink, tokens.opacity.barTrack),
    overflow: 'hidden',
  },
  relleno: { height: '100%', borderRadius: tokens.radius.pill, backgroundColor: tokens.color.ink },
});
