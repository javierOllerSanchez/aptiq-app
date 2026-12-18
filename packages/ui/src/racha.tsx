import { tokens } from '@aptiq/tokens';
import { useEffect, useState } from 'react';
import { Modal, Platform, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, Line, Path, Pattern, Rect } from 'react-native-svg';

import { Button } from './button';
import { mezcla, withAlpha } from './color';
import { Icon } from './icon';
import { LLAMA_ALTO, Llama } from './llama';
import { easeOut } from './motion';
import { Text } from './text';

const { color, motion, opacity, radius, size, spacing, border, type } = tokens;
const muelle = { duration: motion.spring, dampingRatio: motion.springDamping };

export type EstadoDia = 'racha' | 'antes' | 'fallo' | 'vacio';
export interface DiaRacha {
  letra: string;
  nombre: string;
  estado: EstadoDia;
  hoy: boolean;
}

// Geometría de la escena: la llama se apoya a `spacing.m` del suelo.
const ALTO_LLAMA = size.flame * LLAMA_ALTO;
const SUELO = spacing.m;
const CENTRO = SUELO + ALTO_LLAMA / 2;
/** Puntas de la llama (en la vista 32 × 40: principal en (16, 2,5), lateral en (10,4, 11,6)), algo por dentro. */
const PUNTAS = {
  p: { x: 0, y: SUELO + ALTO_LLAMA * (1 - 4.5 / 40) },
  l: { x: (size.flame * (10.4 - 16)) / 32, y: SUELO + ALTO_LLAMA * (1 - 13.5 / 40) },
};

/** Estallido: abanico hacia arriba, posiciones fijas (sin azar en cada render). */
const TIPOS = [
  'a',
  't',
  'r',
  'a',
  't',
  'a',
  'r',
  't',
  'a',
  't',
  'r',
  'a',
  't',
  'a',
  'r',
  't',
] as const;
const ESTALLIDO = TIPOS.map((tipo, i) => {
  const ang = -165 + (150 / (TIPOS.length - 1)) * i;
  const dist = motion.burstDistance * (0.9 + ((i * 37) % 40) / 80);
  const rad = (ang * Math.PI) / 180;
  return {
    tipo,
    x: Math.cos(rad) * dist,
    y: Math.sin(rad) * dist,
    giro: tipo === 'r' ? ang + 90 : 0,
    tam:
      tipo === 'a' ? size.emberSmall + (i % 3) * (size.ember - size.emberSmall) : size.emberSmall,
    espera: motion.flameDraw + (i % 4) * motion.stagger * 0.6,
    dura: motion.flameBurst - (i % 3) * motion.stagger,
  };
});
/** Ascuas en reposo: [x0, x1, x2, duración relativa, espera, tamaño, punta]. */
const ASCUAS = [
  [0, 6, 2, 0.85, 0, size.ember, 'p'],
  [1, -5, -9, 1, 0.22, size.emberSmall, 'p'],
  [-1, 4, 12, 0.9, 0.45, size.ember - 1, 'p'],
  [0, -3, 5, 1.1, 0.65, size.emberSmall - 1, 'p'],
  [0, -5, -12, 0.95, 0.35, size.emberSmall, 'l'],
  [1, -2, -6, 1.15, 0.8, size.emberSmall - 1, 'l'],
  [0, 8, 4, 1.05, 0.12, size.emberSmall, 'p'],
] as const;

/**
 * Ventana de la racha con forma de talón de examen (prototipo `racha.html`, aprobado el
 * 2026-12-18). Sale una vez al día, tras la primera práctica: la llama se enciende entre ondas
 * y ascuas, la cifra sube y se marcan los días. Con «reducir movimiento», solo fundidos.
 */
export function RachaVentana({
  visible,
  dias,
  semana,
  fecha,
  onClose,
}: {
  visible: boolean;
  /** Racha actual, con hoy incluido. */
  dias: number;
  semana: DiaRacha[];
  /** «Dom 18 dic». */
  fecha: string;
  onClose: () => void;
}) {
  const reduce = useReducedMotion();
  const [montada, setMontada] = useState(visible);
  if (visible && !montada) setMontada(true);
  const [disparo, setDisparo] = useState(0);
  const [viva, setViva] = useState(false);
  // Al abrirse, nuevo encendido; al abrirse o cerrarse, la llama deja de arder hasta encenderse.
  const [abierta, setAbierta] = useState(false);
  if (visible !== abierta) {
    setAbierta(visible);
    setViva(false);
    if (visible) setDisparo((n) => n + 1);
  }
  const p = useSharedValue(0);
  const cifra = useSharedValue(0);

  useEffect(() => {
    const fundido = { duration: motion.durationBase, reduceMotion: ReduceMotion.Never };
    if (!visible) {
      p.set(withTiming(0, { ...fundido, easing: easeOut }));
      const t = setTimeout(() => setMontada(false), motion.durationBase);
      return () => clearTimeout(t);
    }
    p.set(reduce ? withTiming(1, fundido) : withSpring(1, muelle));
    cifra.set(0);
    cifra.set(reduce ? 1 : withDelay(motion.countUp - motion.stagger, withSpring(1, muelle)));
    const t = setTimeout(() => setViva(true), reduce ? 0 : motion.flameDraw + motion.countUp);
    return () => clearTimeout(t);
  }, [visible, reduce, p, cifra]);

  const velo = useAnimatedStyle(() => ({ opacity: p.get() }));
  const tarjeta = useAnimatedStyle(() =>
    reduce
      ? { opacity: p.get() }
      : { opacity: Math.min(1, p.get() * 2), transform: [{ scale: 0.92 + 0.08 * p.get() }] },
  );
  const altoCifra = type.scoreNumber.size;
  const rueda = useAnimatedStyle(() => ({ transform: [{ translateY: -altoCifra * cifra.get() }] }));

  if (!montada) return null;
  const nDias = `${dias} ${dias === 1 ? 'día' : 'días'}`;
  return (
    <Modal transparent visible animationType="none" statusBarTranslucent onRequestClose={onClose}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.velo, velo]} />
      <View style={styles.centro} pointerEvents="box-none">
        <Animated.View style={[styles.tarjeta, tarjeta]} accessibilityViewIsModal>
          <Cuadricula />
          <View style={styles.cabecera}>
            <Text variant="label" color="graphiteStrong">
              Racha
            </Text>
            <Text variant="label">{`Nº ${String(dias).padStart(4, '0')}`}</Text>
            <Text variant="label" color="graphiteStrong">
              {fecha}
            </Text>
          </View>
          <Troquel />

          <View style={styles.escena}>
            {!reduce && disparo > 0 && <Fiesta key={disparo} viva={viva} />}
            <View style={styles.llama}>
              <Llama ancho={size.flame} enciende={disparo} viva={viva} />
            </View>
          </View>

          <View
            accessible
            accessibilityRole="header"
            accessibilityLabel={`Racha de ${nDias} seguidos`}
            style={styles.cifra}
          >
            <Animated.View style={rueda}>
              {[Math.max(0, dias - 1), dias].map((n) => (
                <Text key={n} variant="scoreNumber" style={[styles.numero, { height: altoCifra }]}>
                  {n}
                </Text>
              ))}
            </Animated.View>
          </View>
          <Text variant="label" color="graphiteStrong" style={styles.etiqueta}>
            Días seguidos
          </Text>

          <Semana dias={semana} reduce={reduce} />
          <View style={styles.boton}>
            <Button label="Seguir" variant="ink" onPress={onClose} />
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

/** Cuadrícula del talón, más fina que la del papel de fondo. */
function Cuadricula() {
  const g = size.talonGrid;
  return (
    <Svg style={StyleSheet.absoluteFill} accessible={false} importantForAccessibility="no">
      <Defs>
        <Pattern id="talon" width={g} height={g} patternUnits="userSpaceOnUse">
          <Path
            d={`M 0 0.5 H ${g} M 0.5 0 V ${g}`}
            fill="none"
            stroke={color.ink}
            strokeOpacity={opacity.gridLine}
            strokeWidth={border.hairline}
          />
        </Pattern>
      </Defs>
      <Rect y={size.talonHead} width="100%" height="100%" fill="url(#talon)" />
    </Svg>
  );
}

/** Línea de troquel con una muesca a cada lado: el talón se arranca por aquí. */
function Troquel() {
  return (
    <View
      style={styles.troquel}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width="100%" height={border.selected}>
        <Line
          x1="0"
          y1={border.selected / 2}
          x2="100%"
          y2={border.selected / 2}
          stroke={withAlpha(color.ink, opacity.perforation)}
          strokeWidth={border.selected}
          strokeDasharray={[size.flameDash * 2, size.flameDash * 1.5]}
        />
      </Svg>
      <View style={[styles.muesca, styles.muescaIzq]} />
      <View style={[styles.muesca, styles.muescaDer]} />
    </View>
  );
}

/** Ondas, estallido, sombra y ascuas alrededor de la llama. */
function Fiesta({ viva }: { viva: boolean }) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Sombra />
      <Onda espera={motion.stagger * 4} />
      <Onda espera={motion.stagger * 8} fina />
      {ESTALLIDO.map((e, i) => (
        <Chispa key={i} {...e} />
      ))}
      {viva &&
        ASCUAS.map(([x0, x1, x2, d, w, s, punta], i) => (
          <Ascua
            key={i}
            x0={x0}
            x1={x1}
            x2={x2}
            dura={motion.emberRise * d}
            espera={motion.emberRise * w}
            tam={s}
            punta={PUNTAS[punta]}
          />
        ))}
    </View>
  );
}

function Sombra() {
  const k = useSharedValue(0);
  useEffect(() => {
    k.set(withTiming(1, { duration: motion.durationSlow * 2, easing: easeOut }));
  }, [k]);
  const anim = useAnimatedStyle(() => ({
    opacity: k.get(),
    transform: [{ scaleX: 0.3 + 0.7 * k.get() }],
  }));
  return <Animated.View style={[styles.sombra, anim]} />;
}

function Onda({ espera, fina = false }: { espera: number; fina?: boolean }) {
  const k = useSharedValue(0);
  useEffect(() => {
    k.set(withDelay(espera, withTiming(1, { duration: motion.ripple, easing: easeOut })));
  }, [k, espera]);
  const anim = useAnimatedStyle(() => ({
    opacity: k.get() === 0 ? 0 : 0.45 * (1 - k.get()),
    transform: [{ scale: 0.45 + 1.1 * k.get() }],
  }));
  return <Animated.View style={[styles.onda, fina && styles.ondaFina, anim]} />;
}

function Chispa({ tipo, x, y, giro, tam, espera, dura }: (typeof ESTALLIDO)[number]) {
  const k = useSharedValue(0);
  useEffect(() => {
    k.set(
      withDelay(espera, withTiming(1, { duration: dura, easing: Easing.bezier(0.2, 0.7, 0.3, 1) })),
    );
  }, [k, espera, dura]);
  const anim = useAnimatedStyle(() => {
    const t = k.get();
    return {
      opacity: interpolate(t, [0, 0.1, 0.65, 1], [0, 1, 1, 0]),
      transform: [
        { translateX: interpolate(t, [0, 0.65, 1], [0, x * 0.9, x]) },
        { translateY: interpolate(t, [0, 0.65, 1], [0, y, y + spacing.xxl]) },
        { rotate: `${giro}deg` },
        { scale: interpolate(t, [0, 0.65, 1], [0.4, 1, 0.5]) },
      ],
    };
  });
  const forma =
    tipo === 'a'
      ? [styles.ascua, { width: tam, height: tam, marginLeft: -tam / 2, marginBottom: -tam / 2 }]
      : tipo === 'r'
        ? styles.trazo
        : [styles.punto, { width: tam, height: tam, marginLeft: -tam / 2 }];
  return <Animated.View style={[styles.particula, { bottom: CENTRO }, forma, anim]} />;
}

function Ascua({
  x0,
  x1,
  x2,
  dura,
  espera,
  tam,
  punta,
}: {
  x0: number;
  x1: number;
  x2: number;
  dura: number;
  espera: number;
  tam: number;
  punta: { x: number; y: number };
}) {
  const k = useSharedValue(0);
  useEffect(() => {
    k.set(
      withDelay(espera, withRepeat(withTiming(1, { duration: dura, easing: Easing.linear }), -1)),
    );
  }, [k, espera, dura]);
  const anim = useAnimatedStyle(() => {
    const t = k.get();
    return {
      opacity: interpolate(t, [0, 0.12, 0.4, 0.55, 0.75, 1], [0, 1, 0.9, 1, 0.7, 0]),
      transform: [
        { translateX: interpolate(t, [0, 0.4, 0.75, 1], [x0, x1, x2, x2 * 1.4]) },
        {
          translateY: interpolate(
            t,
            [0, 0.4, 0.75, 1],
            [0, -spacing.xxl, -spacing.xxl * 2, -spacing.xxl * 3],
          ),
        },
        { scale: interpolate(t, [0, 0.4, 0.75, 1], [1, 0.9, 0.6, 0.3]) },
      ],
    };
  });
  return (
    <Animated.View
      style={[
        styles.particula,
        styles.ascua,
        styles.ascuaViva,
        { width: tam, height: tam, bottom: punta.y, marginLeft: punta.x - tam / 2 },
        anim,
      ]}
    />
  );
}

function Semana({ dias, reduce }: { dias: DiaRacha[]; reduce: boolean }) {
  return (
    <View style={styles.semana} accessible accessibilityLabel={resumen(dias)}>
      {dias.map((d, i) => (
        <View key={d.letra + i} style={styles.dia}>
          <Burbuja dia={d} orden={i} reduce={reduce} />
          <Text
            variant="label"
            color={d.hoy ? 'ink' : 'graphite'}
            maxFontSizeMultiplier={1.2}
            style={d.estado === 'fallo' && styles.tachado}
          >
            {d.letra}
          </Text>
        </View>
      ))}
    </View>
  );
}

function Burbuja({ dia, orden, reduce }: { dia: DiaRacha; orden: number; reduce: boolean }) {
  const k = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    if (reduce) return;
    const espera = dia.hoy
      ? motion.countUp + motion.durationBase * 2
      : motion.countUp - motion.stagger + orden * motion.stagger;
    k.set(withDelay(espera, withSpring(1, muelle)));
  }, [k, orden, reduce, dia.hoy]);
  const anim = useAnimatedStyle(() => ({
    opacity: Math.min(1, k.get() * 2),
    transform: [{ scale: 0.6 + 0.4 * k.get() }],
  }));
  const { estado } = dia;
  return (
    <Animated.View
      style={[
        styles.burbuja,
        estado === 'racha' && styles.burbujaRacha,
        estado === 'antes' && styles.burbujaAntes,
        estado === 'fallo' && styles.burbujaFallo,
        dia.hoy && estado === 'vacio' && styles.burbujaHoy,
        anim,
      ]}
    >
      {(estado === 'racha' || estado === 'antes') && (
        <Icon
          name="check"
          color={estado === 'racha' ? 'highlighter' : 'paperCard'}
          size={size.weekBubble / 2 + spacing.xs}
          strokeWidth={border.selected * 1.5}
        />
      )}
      {estado === 'fallo' && <View style={styles.raya} />}
    </Animated.View>
  );
}

const resumen = (dias: DiaRacha[]) => {
  const de = (e: EstadoDia) => dias.filter((d) => d.estado === e).map((d) => d.nombre);
  const lista = (xs: string[]) =>
    xs.length > 1 ? `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}` : xs[0];
  return [
    de('racha').length ? `Racha esta semana: ${lista(de('racha'))}` : null,
    de('fallo').length ? `Sin practicar: ${lista(de('fallo'))}` : null,
    de('antes').length ? `Racha anterior: ${lista(de('antes'))}` : null,
  ]
    .filter(Boolean)
    .join('. ');
};

const NOTCH = size.notch;
const styles = StyleSheet.create({
  velo: { backgroundColor: withAlpha(color.ink, opacity.scrim) },
  centro: { flex: 1, justifyContent: 'center', paddingHorizontal: spacing.xxl },
  tarjeta: {
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
    borderRadius: radius.card,
    borderWidth: border.default,
    borderColor: color.ink,
    backgroundColor: color.paperCard,
    overflow: 'hidden',
  },
  cabecera: {
    alignSelf: 'stretch',
    height: size.talonHead,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: color.paperCard,
    marginHorizontal: -spacing.xl,
    paddingHorizontal: spacing.xl,
  },
  troquel: { alignSelf: 'stretch', marginHorizontal: -spacing.xl, justifyContent: 'center' },
  muesca: {
    position: 'absolute',
    width: NOTCH,
    height: NOTCH,
    borderRadius: radius.pill,
    borderWidth: border.default,
    borderColor: color.ink,
    // El velo sobre el papel: parece un agujero en el talón.
    backgroundColor: mezcla(color.paper, color.ink, opacity.scrim),
  },
  muescaIzq: { left: -NOTCH / 2 },
  muescaDer: { right: -NOTCH / 2 },
  escena: {
    alignSelf: 'stretch',
    height: size.flameScene,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  llama: { marginBottom: SUELO },
  sombra: {
    position: 'absolute',
    // Centrada en la base: la llama se posa sobre su sombra.
    bottom: SUELO - spacing.s / 2,
    left: '50%',
    width: size.flame * 0.7,
    marginLeft: -size.flame * 0.35,
    height: spacing.s,
    borderRadius: radius.pill,
    backgroundColor: withAlpha(color.ink, opacity.flameShadow),
  },
  onda: {
    position: 'absolute',
    left: '50%',
    bottom: CENTRO - size.flame * 0.6,
    width: size.flame * 1.2,
    height: size.flame * 1.2,
    marginLeft: -size.flame * 0.6,
    borderRadius: radius.pill,
    borderWidth: border.selected,
    borderColor: color.ink,
  },
  ondaFina: { borderWidth: border.default },
  particula: { position: 'absolute', left: '50%' },
  punto: { borderRadius: radius.pill, backgroundColor: color.ink },
  trazo: {
    width: size.sparkWidth,
    height: size.spark,
    marginLeft: -size.sparkWidth / 2,
    borderRadius: radius.tick,
    backgroundColor: color.ink,
  },
  // Ascua: centro claro, aro de subrayador y filo de tinta; en iOS, además, un halo.
  ascua: {
    borderRadius: radius.pill,
    backgroundColor: color.emberCore,
    borderWidth: border.default,
    borderColor: color.highlighter,
    ...Platform.select({
      ios: {
        shadowColor: color.highlighter,
        shadowOpacity: 1,
        shadowRadius: spacing.xs,
        shadowOffset: { width: 0, height: 0 },
      },
      default: {},
    }),
  },
  ascuaViva: {
    outlineColor: withAlpha(color.ink, opacity.emberRing),
    outlineWidth: border.hairline,
    outlineStyle: 'solid',
  },
  boton: { alignSelf: 'stretch' },
  cifra: { height: type.scoreNumber.size, overflow: 'hidden', marginTop: spacing.xs },
  numero: { textAlign: 'center' },
  etiqueta: { marginTop: spacing.s },
  semana: { flexDirection: 'row', gap: spacing.s, marginVertical: spacing.xl },
  dia: { alignItems: 'center', gap: spacing.xs },
  burbuja: {
    width: size.weekBubble,
    height: size.weekBubble,
    borderRadius: radius.pill,
    borderWidth: border.selected,
    borderColor: withAlpha(color.ink, opacity.emptyBubbleBorder),
    alignItems: 'center',
    justifyContent: 'center',
  },
  burbujaRacha: { backgroundColor: color.ink, borderColor: color.ink },
  burbujaAntes: {
    backgroundColor: withAlpha(color.ink, opacity.streakPastDay),
    borderColor: 'transparent',
  },
  burbujaFallo: { borderStyle: 'dashed', borderColor: withAlpha(color.ink, opacity.perforation) },
  burbujaHoy: { borderColor: color.ink },
  raya: {
    width: spacing.m,
    height: border.selected,
    borderRadius: radius.tick,
    backgroundColor: color.graphite,
  },
  tachado: { textDecorationLine: 'line-through' },
});
