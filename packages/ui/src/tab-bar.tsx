import { tokens } from '@aptiq/tokens';
import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { withAlpha } from './color';
import { Icon, type IconName } from './icon';
import { easeOut } from './motion';
import { PressScale } from './press-scale';
import { textStyle } from './text';

const { color, glass, motion, radius, size, spacing, border } = tokens;

export type Tab = 'home' | 'history' | 'account';

// Fase 5: tres destinos (prototipo aprobado, docs/prototipos/cuenta.html).
const tabs: { key: Tab; icon: IconName; label: string }[] = [
  { key: 'home', icon: 'home', label: 'Inicio' },
  { key: 'history', icon: 'history', label: 'Historial' },
  { key: 'account', icon: 'profile', label: 'Cuenta' },
];

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedText = Animated.Text;

const H = size.tabBar;
const R = radius.nav;
const B = size.tabBubble;
/** Centro de la burbuja: asoma por encima de la barra, acunada en la muesca. */
const CY = spacing.xs;
/** Medio ancho y fondo de la muesca: la burbuja más su holgura. */
const A = B / 2 + size.tabBubbleGap;
const D = CY + A;
/** Hombro de la muesca: lo que tarda el borde en empezar a bajar. */
const S = spacing.s;
/** Lo que sube el icono activo para quedar dentro de la burbuja. */
const SUBE = H / 2 - CY;

// Criterio de Emil Kowalski: muelles para lo que se mueve (se pueden interrumpir a mitad),
// rebote leve en la navegación y nunca en el simulacro.
const desliza = { duration: motion.spring + motion.durationBase / 2, dampingRatio: 0.78 };
const cae = { duration: motion.spring, dampingRatio: 0.7 };
const asienta = { duration: motion.spring, dampingRatio: 0.5 };

/** La muesca y la burbuja no se salen por las esquinas redondeadas. */
function centrar(w: number, cx: number) {
  'worklet';
  return Math.min(Math.max(cx, R + A + S), w - R - A - S);
}

/** Contorno de la barra con la muesca en `x` (se calcula en el hilo de animación). */
function forma(w: number, x: number) {
  'worklet';
  return [
    `M ${R} 0`,
    `L ${x - A - S} 0`,
    `C ${x - A} 0 ${x - A + S / 2} ${D} ${x} ${D}`,
    `C ${x + A - S / 2} ${D} ${x + A} 0 ${x + A + S} 0`,
    `L ${w - R} 0`,
    `A ${R} ${R} 0 0 1 ${w} ${R}`,
    `L ${w} ${H - R}`,
    `A ${R} ${R} 0 0 1 ${w - R} ${H}`,
    `L ${R} ${H}`,
    `A ${R} ${R} 0 0 1 0 ${H - R}`,
    `L 0 ${R}`,
    `A ${R} ${R} 0 0 1 ${R} 0`,
    'Z',
  ].join(' ');
}

/**
 * Barra de navegación flotante (2026-12-01): sobre la pestaña activa, una burbuja `ink` de la hoja
 * de respuestas abarca el icono, que pasa a `highlighter`, acunada en una muesca de la barra. Al
 * cambiar de pestaña la burbuja viaja con un muelle y se estira un poco mientras se mueve; el icono
 * nuevo sube a la burbuja justo después y el viejo cae a su sitio. Solo la activa muestra su
 * nombre. Con «reducir movimiento», todo cambia sin desplazarse.
 */
export function TabBar({ active, onSelect }: { active: Tab; onSelect: (tab: Tab) => void }) {
  const reduce = useReducedMotion();
  const [ancho, setAncho] = useState(0);
  // Centro de cada pestaña, medido al pintarse.
  const [centros, setCentros] = useState<Partial<Record<Tab, number>>>({});
  const destino = centros[active];
  const cx = useSharedValue(-1);
  const estira = useSharedValue(0);

  useEffect(() => {
    if (destino === undefined) return;
    // La primera vez se coloca sin animar: la barra no «llega» desde fuera al abrir la app.
    if (cx.value < 0 || reduce) {
      cx.value = destino;
      return;
    }
    cx.value = withSpring(destino, desliza);
    // Se estira al arrancar y se asienta con un leve vaivén al llegar (squash and stretch).
    estira.value = withSequence(
      withTiming(1, { duration: motion.durationFast, easing: easeOut }),
      withSpring(0, asienta),
    );
  }, [destino, reduce, cx, estira]);

  const contorno = useAnimatedProps(() => ({
    d: forma(ancho, centrar(ancho, cx.value < 0 ? ancho / 2 : cx.value)),
  }));
  const burbuja = useAnimatedStyle(() => ({
    opacity: cx.value < 0 ? 0 : 1,
    transform: [
      { translateX: centrar(ancho, cx.value) - B / 2 },
      { scaleX: 1 + 0.16 * estira.value },
      { scaleY: 1 - 0.1 * estira.value },
    ],
  }));

  return (
    <View
      style={styles.barra}
      onLayout={(e) => setAncho(e.nativeEvent.layout.width)}
      accessibilityRole="tablist"
    >
      {ancho > 0 && (
        <Svg width={ancho} height={H} style={StyleSheet.absoluteFill} pointerEvents="none">
          <AnimatedPath
            animatedProps={contorno}
            fill={glass.fallbackFill}
            stroke={glass.border}
            strokeWidth={border.hairline}
          />
        </Svg>
      )}
      <Animated.View style={[styles.burbuja, burbuja]} pointerEvents="none" />
      {tabs.map((t) => (
        <Pestana
          key={t.key}
          icon={t.icon}
          label={t.label}
          selected={t.key === active}
          reduce={reduce}
          onLayout={(c) => setCentros((h) => (h[t.key] === c ? h : { ...h, [t.key]: c }))}
          onPress={() => {
            if (t.key !== active) Haptics.selectionAsync().catch(() => {});
            onSelect(t.key);
          }}
        />
      ))}
    </View>
  );
}

function Pestana({
  icon,
  label,
  selected,
  reduce,
  onLayout,
  onPress,
}: {
  icon: IconName;
  label: string;
  selected: boolean;
  reduce: boolean;
  onLayout: (centro: number) => void;
  onPress: () => void;
}) {
  // Posición (muelle, puede pasarse un poco) y color (fundido, nunca pasa de 1) por separado.
  const sube = useSharedValue(selected ? 1 : 0);
  const tono = useSharedValue(selected ? 1 : 0);
  useEffect(() => {
    const v = selected ? 1 : 0;
    if (reduce) {
      sube.value = v;
      tono.value = withTiming(v, { duration: motion.durationBase });
      return;
    }
    // El icono nuevo espera a que llegue la burbuja; el viejo cae enseguida.
    sube.value = selected ? withDelay(motion.stagger * 2, withSpring(1, cae)) : withSpring(0, cae);
    tono.value = withDelay(
      selected ? motion.stagger * 2 : 0,
      withTiming(v, { duration: motion.durationBase, easing: easeOut }),
    );
  }, [selected, reduce, sube, tono]);

  const icono = useAnimatedStyle(() => ({ transform: [{ translateY: -SUBE * sube.value }] }));
  const encendido = useAnimatedStyle(() => ({ opacity: tono.value }));
  const nombre = useAnimatedStyle(() => ({
    opacity: tono.value,
    transform: [{ translateY: reduce ? 0 : spacing.xs * (1 - tono.value) }],
  }));

  return (
    <PressScale
      onPress={onPress}
      onLayout={(e) => onLayout(e.nativeEvent.layout.x + e.nativeEvent.layout.width / 2)}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      style={styles.pestana}
    >
      <Animated.View style={icono}>
        {/* Gris fuera; dentro de la burbuja, subrayador (fundido cruzado). */}
        <Icon name={icon} color="graphite" />
        <Animated.View style={[StyleSheet.absoluteFill, encendido]}>
          <Icon name={icon} color="highlighter" />
        </Animated.View>
      </Animated.View>
      <AnimatedText
        // Solo se ve el de la pestaña activa; el lector de pantalla oye todos por su etiqueta.
        style={[textStyle('label'), styles.nombre, nombre]}
        importantForAccessibility="no"
        maxFontSizeMultiplier={1.2}
        numberOfLines={1}
      >
        {label}
      </AnimatedText>
    </PressScale>
  );
}

const styles = StyleSheet.create({
  barra: {
    flexDirection: 'row',
    height: H,
    // Los centros de las pestañas quedan lejos de las esquinas: la muesca no las pisa.
    paddingHorizontal: spacing.s,
    borderRadius: R,
    boxShadow: `0 ${glass.shadow.offsetY}px ${glass.shadow.radius}px ${withAlpha(glass.shadow.color, glass.shadow.opacity)}`,
  },
  burbuja: {
    position: 'absolute',
    top: CY - B / 2,
    left: 0,
    width: B,
    height: B,
    borderRadius: radius.pill,
    backgroundColor: color.ink,
    borderWidth: border.selected,
    borderColor: color.paperCard,
  },
  pestana: {
    flex: 1,
    minHeight: size.touchMin,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Bajo la muesca, al pie de la barra.
  nombre: { position: 'absolute', bottom: spacing.s, color: color.ink },
});
