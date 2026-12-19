import { type Item, reviewOf } from '@aptiq/engine';
import { tokens } from '@aptiq/tokens';
import { Icon, PressScale, Text } from '@aptiq/ui';
import { router } from 'expo-router';
import { type ReactNode, useEffect, useState } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, ReduceMotion } from 'react-native-reanimated';

import { useStore } from '@/data/provider';
import { nombreOpcion } from '@/practice/run';
import { yaReportada } from '@/reports/reports';
import { Reportar } from '@/screens/reportar';

/** Une el operador con su número («+ 24») para que no se parta entre líneas. */
export const pegar = (t: string) => t.replace(/([+\-−×÷=]) (?=\d)/g, '$1 ');

/**
 * Explicación paso a paso, error de cada opción incorrecta y truco (EXP-01, EXP-02, EXP-03).
 * Pregunta v2, opción A (2026-12-19): sello en vez de frase, la regla con su icono y el paso a
 * paso numerado y plegado. Método y reportar son iconos: en Práctica van en la barra, junto a
 * «Siguiente» (`acciones={false}` y `AccionesExplicacion` allí).
 */
export function Explicacion({
  item,
  answer,
  anunciar = false,
  abierta = false,
  acciones = true,
}: {
  item: Item;
  answer: number | null;
  /** En Práctica, el veredicto se anuncia al lector de pantalla al confirmar. */
  anunciar?: boolean;
  /** Paso a paso desplegado de entrada (repaso); en Práctica empieza plegado (guía §7 bis). */
  abierta?: boolean;
  /** Método y reportar debajo (repaso). En Práctica van en la barra inferior. */
  acciones?: boolean;
}) {
  const [paso, setPaso] = useState(abierta);
  const r = reviewOf(item, answer);
  const correcta = nombreOpcion(item, item.answerIndex);
  // El color de las opciones ya dice cuál es la buena: a la vista, solo el sello; el lector
  // de pantalla oye la frase entera.
  const veredicto = r.correct
    ? 'Correcta.'
    : r.blank
      ? `En blanco. La correcta es la ${correcta}.`
      : `Incorrecta. La correcta es la ${correcta}.`;

  useEffect(() => {
    if (anunciar) AccessibilityInfo.announceForAccessibility(veredicto);
  }, [anunciar, veredicto]);

  const pasos: [string, ReactNode][] = [
    ['Observa', pegar(item.explanation.observe)],
    ['Aplica', pegar(item.explanation.apply)],
    [
      'Las demás',
      item.explanation.distractors.map((d, i) => {
        const tuya = d.optionIndex === answer;
        return (
          <Text key={d.optionIndex} color={tuya ? 'sealText' : 'ink'}>
            {i > 0 ? '\n' : ''}
            {tuya ? 'Tu respuesta, ' : ''}
            {nombreOpcion(item, d.optionIndex)}: {pegar(d.error)}
          </Text>
        );
      }),
    ],
    ['Truco', pegar(r.tip)],
  ];

  return (
    <View style={styles.box}>
      <View style={styles.fila} accessible accessibilityLabel={veredicto}>
        <Sello estado={r.correct ? 'acierto' : r.blank ? 'blanco' : 'fallo'} />
      </View>
      <Animated.View
        entering={FadeInDown.duration(tokens.motion.durationSlow).delay(tokens.motion.durationFast)}
        style={styles.tarjeta}
      >
        <View style={styles.regla} accessible>
          <View style={styles.reglaIcono}>
            <Icon name="regla" color="paperCard" />
          </View>
          <View style={styles.flex}>
            <Text variant="label" color="graphite">
              Regla
            </Text>
            <Text>{pegar(item.explanation.rule)}</Text>
          </View>
        </View>
        <PressScale
          onPress={() => setPaso((v) => !v)}
          accessibilityRole="button"
          accessibilityLabel={`Paso a paso, ${pasos.length} pasos`}
          accessibilityState={{ expanded: paso }}
          style={styles.plegable}
        >
          <Text variant="label">Paso a paso</Text>
          <Text variant="label" color="graphite">
            · {pasos.length}
          </Text>
          <View style={[styles.flecha, paso && styles.girado]}>
            <Icon name="chevron" size={tokens.size.chevron} />
          </View>
        </PressScale>
        {paso && (
          // Solo fundido: también con «reducir movimiento».
          <Animated.View
            entering={FadeIn.duration(tokens.motion.durationBase).reduceMotion(ReduceMotion.Never)}
            style={styles.pasos}
          >
            {pasos.map(([titulo, texto], i) => (
              <View key={titulo} style={styles.paso} accessible>
                <View style={[styles.numero, i === pasos.length - 1 && styles.numeroTruco]}>
                  <Text variant="formula">{i + 1}</Text>
                </View>
                <Text style={styles.flex}>
                  <Text variant="bodyStrong">{titulo}. </Text>
                  {texto}
                </Text>
              </View>
            ))}
          </Animated.View>
        )}
      </Animated.View>
      {acciones && (
        <View style={styles.fila}>
          <AccionesExplicacion item={item} answer={answer} />
        </View>
      )}
    </View>
  );
}

function Sello({ estado }: { estado: 'acierto' | 'fallo' | 'blanco' }) {
  const acierto = estado === 'acierto';
  return (
    <View style={[styles.sello, acierto ? styles.selloAcierto : styles.selloFallo]}>
      <Icon
        name={acierto ? 'check' : 'cross'}
        color={acierto ? 'highlighter' : 'sealText'}
        size={tokens.size.chevron * 0.8}
        strokeWidth={3}
      />
      <Text variant="label" color={acierto ? 'paperCard' : 'sealText'}>
        {acierto ? 'Acierto' : estado === 'fallo' ? 'Fallo' : 'En blanco'}
      </Text>
    </View>
  );
}

/** Método del tipo y reportar un error, como dos botones de icono (con su nombre para el lector). */
export function AccionesExplicacion({ item, answer }: { item: Item; answer: number | null }) {
  const store = useStore();
  const [hoja, setHoja] = useState(false);
  const [reportada, setReportada] = useState(false);
  useEffect(() => {
    void yaReportada(store, item.type, item.seed).then(setReportada);
  }, [store, item.type, item.seed]);
  return (
    <>
      <PressScale
        accessibilityRole="button"
        accessibilityLabel="Cómo se resuelve este tipo"
        onPress={() => router.push({ pathname: '/metodo', params: { tipo: item.type } })}
        style={styles.accion}
      >
        <Icon name="metodo" />
      </PressScale>
      <PressScale
        accessibilityRole="button"
        accessibilityLabel={reportada ? 'Error reportado. Gracias.' : 'Reportar un error'}
        accessibilityState={{ disabled: reportada }}
        disabled={reportada}
        onPress={() => setHoja(true)}
        style={[styles.accion, reportada && styles.accionHecha]}
      >
        <Icon name={reportada ? 'check' : 'flag'} />
      </PressScale>
      <Reportar
        item={item}
        answer={answer}
        visible={hoja}
        onClose={() => setHoja(false)}
        onSent={() => {
          setHoja(false);
          setReportada(true);
          AccessibilityInfo.announceForAccessibility('Error reportado. Gracias.');
        }}
      />
    </>
  );
}

const { border, color, radius, size, spacing } = tokens;
const styles = StyleSheet.create({
  box: { gap: spacing.m },
  flex: { flex: 1 },
  fila: { flexDirection: 'row', gap: spacing.s },
  sello: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: size.levelBubble + spacing.xs,
    paddingHorizontal: spacing.s,
    borderRadius: radius.pill,
  },
  selloAcierto: { backgroundColor: color.ink },
  selloFallo: { borderWidth: border.default, borderColor: color.seal },
  tarjeta: {
    borderRadius: radius.card,
    borderWidth: border.hairline,
    borderColor: color.line,
    backgroundColor: color.paperCard,
    overflow: 'hidden',
  },
  regla: { flexDirection: 'row', gap: spacing.m, padding: spacing.l },
  reglaIcono: {
    width: size.settingsIcon,
    height: size.settingsIcon,
    borderRadius: radius.tile,
    backgroundColor: color.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plegable: {
    minHeight: size.touchMin,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.l,
    borderTopWidth: border.hairline,
    borderTopColor: color.line,
  },
  flecha: { marginLeft: 'auto' },
  girado: { transform: [{ rotate: '90deg' }] },
  pasos: { paddingHorizontal: spacing.l, paddingBottom: spacing.l, gap: spacing.m },
  paso: { flexDirection: 'row', gap: spacing.s },
  numero: {
    width: size.levelBubble + spacing.xs / 2,
    height: size.levelBubble + spacing.xs / 2,
    borderRadius: radius.pill,
    borderWidth: border.default,
    borderColor: color.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numeroTruco: { backgroundColor: color.highlighter },
  accion: {
    width: size.buttonHeight,
    height: size.buttonHeight,
    borderRadius: radius.button,
    borderWidth: border.default,
    borderColor: color.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accionHecha: { borderColor: color.line },
});
