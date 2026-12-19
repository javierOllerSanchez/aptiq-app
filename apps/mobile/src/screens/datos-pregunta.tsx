import type { Item } from '@aptiq/engine';
import { tokens } from '@aptiq/tokens';
import { Text } from '@aptiq/ui';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

/**
 * Datos de cada tipo, fuera de la frase (pregunta v2, 2026-12-19): el enunciado se queda en la
 * instrucción y los datos se pintan con su forma (tabla, clave, operación). Solo cambia cómo se
 * ve: la pregunta y su texto completo (que oye el lector de pantalla) son los del motor.
 */
export type Datos = { pregunta: string; bloque: ReactNode };

type Fila = { left: string; right: string };
type Ejemplo = { plain: string; code: string };

export function datosDe(item: Item): Datos | null {
  const stem = item.stem as Record<string, unknown> & { text: string };
  if (item.type === 'DAT.COMPARA' && Array.isArray(stem.rows)) {
    return { pregunta: stem.text.split('\n')[0]!, bloque: <Tabla filas={stem.rows as Fila[]} /> };
  }
  if (
    item.type === 'COD.CRIPTO' &&
    Array.isArray(stem.examples) &&
    typeof stem.target === 'string'
  ) {
    const ejemplos = stem.examples as Ejemplo[];
    // Solo si cada letra tiene su símbolo: si no, la frase de siempre.
    if (!ejemplos.every((e) => [...e.plain].length === [...e.code].length)) return null;
    return {
      pregunta: 'Con la misma clave, ¿cómo se escribe la palabra de abajo?',
      bloque: <Clave ejemplos={ejemplos} objetivo={stem.target} />,
    };
  }
  if (item.type === 'NUM.CALC') {
    const m = /^¿Cuál es el resultado de (.+)\?$/.exec(stem.text);
    if (m) return { pregunta: '¿Cuál es el resultado?', bloque: <Operacion texto={m[1]!} /> };
  }
  return null;
}

/** Comparar datos: filas numeradas con las dos columnas alineadas en monoespaciada. */
function Tabla({ filas }: { filas: Fila[] }) {
  return (
    <View style={styles.tabla}>
      {filas.map((f, i) => (
        <View key={i} style={[styles.fila, i > 0 && styles.filaRaya]}>
          <Text variant="formula" color="graphite" style={styles.numero}>
            {i + 1}
          </Text>
          <Text variant="timer" style={styles.celda} maxFontSizeMultiplier={1.3}>
            {f.left}
          </Text>
          <View style={styles.divisor} />
          <Text variant="timer" style={styles.celda} maxFontSizeMultiplier={1.3}>
            {f.right}
          </Text>
        </View>
      ))}
    </View>
  );
}

/** Códigos: cada letra con su símbolo debajo; la palabra que se busca, con casillas vacías. */
function Clave({ ejemplos, objetivo }: { ejemplos: Ejemplo[]; objetivo: string }) {
  return (
    <View style={styles.clave}>
      {ejemplos.map((e, i) => (
        <Palabra key={i} arriba={[...e.plain]} abajo={[...e.code]} />
      ))}
      <View style={styles.objetivo}>
        <Palabra arriba={[...objetivo]} abajo={null} />
      </View>
    </View>
  );
}

function Palabra({ arriba, abajo }: { arriba: string[]; abajo: string[] | null }) {
  return (
    <View style={styles.palabra}>
      {arriba.map((l, i) => (
        <View key={i} style={styles.par}>
          <Text variant="timer" maxFontSizeMultiplier={1.3}>
            {l}
          </Text>
          <View style={[styles.casilla, !abajo && styles.vacia]}>
            <Text
              variant="timer"
              color={abajo ? 'paperCard' : 'graphite'}
              maxFontSizeMultiplier={1.3}
            >
              {abajo ? abajo[i] : '?'}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
}

/** Cálculo directo: la operación, grande y aparte. */
function Operacion({ texto }: { texto: string }) {
  return (
    <View style={styles.operacion}>
      <Text variant="code" maxFontSizeMultiplier={1.3}>
        {texto} = ?
      </Text>
    </View>
  );
}

const { border, color, radius, size, spacing } = tokens;
const styles = StyleSheet.create({
  tabla: {
    borderRadius: radius.tile,
    borderWidth: border.hairline,
    borderColor: color.line,
    backgroundColor: color.white,
    overflow: 'hidden',
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: size.touchMin,
    paddingHorizontal: spacing.m,
    gap: spacing.s,
  },
  filaRaya: { borderTopWidth: border.hairline, borderTopColor: color.line },
  numero: { width: size.icon },
  celda: { flex: 1, textAlign: 'center' },
  divisor: { width: border.default, alignSelf: 'stretch', backgroundColor: color.line },
  clave: { gap: spacing.m },
  objetivo: {
    paddingTop: spacing.m,
    borderTopWidth: border.hairline,
    borderTopColor: color.line,
    borderStyle: 'dashed',
  },
  palabra: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  par: { alignItems: 'center', gap: spacing.xs / 2 },
  casilla: {
    minWidth: size.codeSlot + spacing.xs,
    minHeight: size.codeSlot + spacing.s,
    paddingHorizontal: spacing.xs / 2,
    borderRadius: radius.tick,
    backgroundColor: color.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vacia: {
    backgroundColor: color.white,
    borderWidth: border.default,
    borderColor: color.ink,
    borderStyle: 'dashed',
  },
  operacion: {
    alignItems: 'center',
    paddingVertical: spacing.m,
    borderRadius: radius.tile,
    backgroundColor: color.white,
    borderWidth: border.hairline,
    borderColor: color.line,
  },
});
