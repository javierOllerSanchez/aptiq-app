import { tokens } from '@aptiq/tokens';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { withAlpha } from './color';
import { Text } from './text';

const { color, opacity, size, spacing } = tokens;

/**
 * Iconos de logro (prototipo cuenta-logros, 2026-12-17), construidos como el logotipo y los símbolos
 * de aptitud: trazo grueso redondeado y una sola pieza «marcada». Caja de 64.
 */
const ICONOS: Record<string, { trazo: string; marca: string }> = {
  'primer-simulacro': {
    trazo: 'M16 6h32v52H16ZM24 40h16M24 50h10',
    marca: 'M25 22a7 7 0 1 0 14 0a7 7 0 1 0-14 0',
  },
  'racha-3': {
    trazo:
      'M5 32a7 7 0 1 0 14 0a7 7 0 1 0-14 0M25 32a7 7 0 1 0 14 0a7 7 0 1 0-14 0M19 32h6M39 32h6',
    marca: 'M45 32a7 7 0 1 0 14 0a7 7 0 1 0-14 0',
  },
  'preguntas-100': {
    trazo: 'M6 20l6-6v36M21 41a9 9 0 1 0 18 0a9 9 0 1 0-18 0',
    marca: 'M43 41a9 9 0 1 0 18 0a9 9 0 1 0-18 0',
  },
  'racha-7': { trazo: 'M8 14h48v42H8ZM20 8v6M44 8v6M25 34h14l-8 14', marca: 'M8 14h48v12H8Z' },
  'nivel-3': { trazo: 'M8 42h12v14H8ZM26 28h12v28H26Z', marca: 'M44 12h12v44H44Z' },
  'nota-minima': {
    trazo: 'M16 24a16 16 0 1 0 32 0a16 16 0 1 0-32 0M22 37v21l10-6 10 6V37',
    marca: 'M25 24a7 7 0 1 0 14 0a7 7 0 1 0-14 0',
  },
  // Invitar (2026-12-18): dos personas, tres personas y una semana de Premium (talón con 7 casillas).
  'invitar-1': {
    trazo:
      'M8 30a8 8 0 1 0 16 0a8 8 0 1 0-16 0M2 58c0-9 6-15 14-15s14 6 14 15M34 58c0-9 6-15 14-15s14 6 14 15',
    marca: 'M40 30a8 8 0 1 0 16 0a8 8 0 1 0-16 0',
  },
  'invitar-3': {
    trazo:
      'M4 26a7 7 0 1 0 14 0a7 7 0 1 0-14 0M46 26a7 7 0 1 0 14 0a7 7 0 1 0-14 0M2 52c0-8 4-13 9-13s9 5 9 13M44 52c0-8 4-13 9-13s9 5 9 13M20 58c0-10 5-16 12-16s12 6 12 16',
    marca: 'M24 24a8 8 0 1 0 16 0a8 8 0 1 0-16 0',
  },
  'invitar-7': {
    trazo: 'M6 14h52v36H6ZM32 14v36M14 26h8M42 26h8M14 38h8',
    marca: 'M42 36h8v6h-8Z',
  },
};
// Mismo grosor relativo que el logotipo y los símbolos de aptitud.
const TRAZO = 5.5;

/** Icono de un logro: trazo en `trazo` y la pieza marcada en `marca`. Sin icono, nada. */
export function AchievementIcon({
  id,
  dimension,
  trazo,
  marca,
}: {
  id: string;
  dimension: number;
  trazo: string;
  marca: string;
}) {
  const icono = ICONOS[id];
  if (!icono) return null;
  return (
    <Svg width={dimension} height={dimension} viewBox="0 0 64 64">
      <Path
        d={icono.marca}
        fill={marca}
        stroke={marca}
        strokeWidth={TRAZO}
        strokeLinejoin="round"
      />
      <Path
        d={icono.trazo}
        fill="none"
        stroke={trazo}
        strokeWidth={TRAZO}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/**
 * Medalla: conseguida, de tinta con el trazo en papel y la marca en amarillo (como el icono de la
 * app); pendiente, de papel con el icono apagado y un aro que se cierra con lo hecho.
 */
export function Medal({
  id,
  conseguido,
  progreso,
}: {
  id: string;
  conseguido: boolean;
  progreso: number;
}) {
  const d = size.medal;
  const r = d / 2 - size.medalRing / 2;
  const vuelta = 2 * Math.PI * r;
  return (
    <View style={styles.medalla}>
      <Svg width={d} height={d} style={StyleSheet.absoluteFill}>
        {conseguido ? (
          <Circle cx={d / 2} cy={d / 2} r={d / 2} fill={color.ink} />
        ) : (
          <>
            <Circle
              cx={d / 2}
              cy={d / 2}
              r={r}
              fill={color.paperCard}
              stroke={withAlpha(color.ink, opacity.pendingTick)}
              strokeWidth={size.medalRing}
            />
            {/* Sin avance no hay aro: el extremo redondo pintaría un punto. */}
            {progreso > 0 && (
              <Circle
                cx={d / 2}
                cy={d / 2}
                r={r}
                fill="none"
                stroke={color.ink}
                strokeWidth={size.medalRing}
                strokeLinecap="round"
                strokeDasharray={[vuelta * Math.max(0, Math.min(1, progreso)), vuelta]}
                transform={`rotate(-90 ${d / 2} ${d / 2})`}
              />
            )}
          </>
        )}
      </Svg>
      <View style={!conseguido && { opacity: opacity.medalPending }}>
        <AchievementIcon
          id={id}
          dimension={size.medalIcon}
          trazo={conseguido ? color.paper : color.ink}
          marca={conseguido ? color.highlighter : color.ink}
        />
      </View>
    </View>
  );
}

export interface LogroVista {
  id: string;
  titulo: string;
  progreso: number;
  conseguido: boolean;
}

/** Rejilla de logros de Cuenta: tres por fila, medalla, nombre y, si falta, el porcentaje. */
export function AchievementGrid({ logros }: { logros: readonly LogroVista[] }) {
  return (
    <View style={styles.rejilla}>
      {logros.map((l) => {
        const pct = Math.round(l.progreso * 100);
        return (
          <View
            key={l.id}
            style={styles.logro}
            accessible
            accessibilityLabel={
              l.conseguido ? `${l.titulo}: conseguido` : `${l.titulo}: ${pct} % hecho`
            }
          >
            <Medal id={l.id} conseguido={l.conseguido} progreso={l.progreso} />
            <Text
              variant="caption"
              weight={l.conseguido ? 600 : 400}
              color={l.conseguido ? 'ink' : 'graphiteStrong'}
              style={styles.centro}
            >
              {l.titulo}
            </Text>
            {!l.conseguido && (
              <Text variant="formula" color="graphite">
                {pct} %
              </Text>
            )}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  medalla: {
    width: size.medal,
    height: size.medal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rejilla: { flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.xl },
  logro: { width: '33.333%', alignItems: 'center', gap: spacing.s, paddingHorizontal: spacing.xs },
  centro: { textAlign: 'center' },
});
