import { tokens } from '@aptiq/tokens';
import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, G, Path } from 'react-native-svg';

import { easeOut } from './motion';

const { color, motion, size } = tokens;

/**
 * Letras con las piezas del logotipo (docs/marca/logo-aptiq.svg, vista de alto 120, trazo 9):
 * círculos de radio 20 entre 35 y 75, palos hasta 80, ascendentes desde 16. Prototipo
 * `inicio-sesion-hoy.html`, aprobado el 2026-12-18. `bola`: la letra tiene un círculo que se
 * puede marcar en amarillo, como la «p» del logotipo.
 */
type Trazo = { d: string } | { cx: number; r: number; bola?: boolean };
const LETRAS: Record<string, { ancho: number; trazos: (x: number) => Trazo[] }> = {
  a: { ancho: 40, trazos: (x) => [{ cx: x + 20, r: 20, bola: true }, { d: `M${x + 40} 35V80` }] },
  o: { ancho: 40, trazos: (x) => [{ cx: x + 20, r: 20, bola: true }] },
  c: { ancho: 38, trazos: (x) => [{ d: `M${x + 37} 44A20 20 0 1 0 ${x + 37} 66` }] },
  e: { ancho: 40, trazos: (x) => [{ d: `M${x + 1} 55H${x + 40}A20 20 0 1 0 ${x + 36} 67` }] },
  n: {
    ancho: 36,
    trazos: (x) => [{ d: `M${x} 35V80` }, { d: `M${x} 55A18 18 0 0 1 ${x + 36} 55V80` }],
  },
  u: {
    ancho: 36,
    trazos: (x) => [{ d: `M${x} 35V57A18 18 0 0 0 ${x + 36} 57` }, { d: `M${x + 36} 35V80` }],
  },
  h: {
    ancho: 36,
    trazos: (x) => [{ d: `M${x} 16V80` }, { d: `M${x} 55A18 18 0 0 1 ${x + 36} 55V80` }],
  },
  i: { ancho: 0, trazos: (x) => [{ d: `M${x} 35V80` }] },
  l: { ancho: 14, trazos: (x) => [{ d: `M${x} 16V66Q${x} 80 ${x + 14} 80` }] },
  t: {
    ancho: 25,
    trazos: (x) => [
      { d: `M${x + 11} 16V66Q${x + 11} 80 ${x + 25} 80` },
      { d: `M${x} 35H${x + 24}` },
    ],
  },
  r: {
    ancho: 24,
    trazos: (x) => [{ d: `M${x} 35V80` }, { d: `M${x} 57A20 20 0 0 1 ${x + 24} 37` }],
  },
  s: {
    ancho: 32,
    trazos: (x) => [
      {
        d: `M${x + 31} 41C${x + 27} 36 ${x + 22} 35 ${x + 16} 35C${x + 8} 35 ${x + 2} 39 ${x + 2} 45.5C${x + 2} 52 ${x + 9} 54 ${x + 16} 55C${x + 24} 56 ${x + 32} 58 ${x + 32} 65C${x + 32} 71 ${x + 25} 75 ${x + 16} 75C${x + 9} 75 ${x + 3} 73 ${x} 68`,
      },
    ],
  },
};
const HUECO = 21;
const MARGEN = 10;
const ALTO_VISTA = 120;
/** Largo de trazo de sobra para dibujar cualquier pieza (la más larga, un círculo, mide 126). */
const LARGO = 140;

/** Geometría de una palabra; exportada para las pruebas. */
export function piezas(texto: string) {
  let x = MARGEN;
  const lista: { trazo: Trazo; letra: number }[] = [];
  const puntos: number[] = [];
  [...texto].forEach((ch, k) => {
    const l = LETRAS[ch];
    if (!l) throw new Error(`Letra sin dibujar en el rótulo: ${ch}`);
    l.trazos(x).forEach((trazo) => lista.push({ trazo, letra: k }));
    if (ch === 'i') puntos.push(x);
    x += l.ancho + HUECO;
  });
  return { lista, puntos, ancho: x - HUECO + MARGEN };
}

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/**
 * Título de pestaña dibujado como el logotipo («historial», «cuenta»): mismo tamaño que el
 * logotipo de Inicio y una sola letra marcada en amarillo. Se traza una vez al montarse; con
 * «reducir movimiento», aparece ya dibujado.
 */
export function Rotulo({
  texto,
  marcada,
  etiqueta,
}: {
  /** En minúsculas, con las letras de LETRAS. */
  texto: string;
  /** Posición de la letra con círculo que va en amarillo. */
  marcada: number;
  /** Lo que lee el lector de pantalla («Historial»). */
  etiqueta: string;
}) {
  const reduce = useReducedMotion();
  const p = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    if (reduce) return;
    p.set(
      withDelay(motion.durationFast, withTiming(1, { duration: motion.countUp, easing: easeOut })),
    );
  }, [p, reduce]);
  const { lista, puntos, ancho } = piezas(texto);
  // El logotipo de Inicio mide size.logo de ancho para una vista de 240 × 120.
  const alto = size.logo / 2;
  return (
    <View accessible accessibilityRole="header" accessibilityLabel={etiqueta}>
      <Svg width={(alto * ancho) / ALTO_VISTA} height={alto} viewBox={`0 0 ${ancho} ${ALTO_VISTA}`}>
        <G
          fill="none"
          stroke={color.ink}
          strokeWidth={9}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {lista.map(({ trazo, letra }, i) => (
            <Pieza key={i} trazo={trazo} p={p} marcada={letra === marcada} />
          ))}
        </G>
        {puntos.map((x) => (
          <Circle key={x} cx={x} cy={16} r={6.5} fill={color.ink} />
        ))}
      </Svg>
    </View>
  );
}

function Pieza({
  trazo,
  p,
  marcada,
}: {
  trazo: Trazo;
  p: { get: () => number };
  marcada: boolean;
}) {
  const props = useAnimatedProps(() => ({ strokeDashoffset: LARGO * (1 - p.get()) }));
  if ('d' in trazo)
    return <AnimatedPath d={trazo.d} strokeDasharray={[LARGO, LARGO]} animatedProps={props} />;
  return (
    <AnimatedCircle
      cx={trazo.cx}
      cy={55}
      r={trazo.r}
      fill={marcada && trazo.bola ? color.highlighter : 'none'}
      strokeDasharray={[LARGO, LARGO]}
      animatedProps={props}
    />
  );
}
