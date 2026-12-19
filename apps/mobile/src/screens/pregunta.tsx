import { type Item, registry } from '@aptiq/engine';
import { tokens } from '@aptiq/tokens';
import { Figure, Text } from '@aptiq/ui';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { datosDe } from '@/screens/datos-pregunta';

/**
 * «¿Qué número continúa la serie? 7, 19, 55, ?» → pregunta y términos, para pintarlos en casillas
 * (`SeriesTile`, guía §5). Solo series de números o letras en una línea; si no encaja, null.
 */
export function partirSerie(texto: string): { pregunta: string; terminos: string[] } | null {
  const m = /^(¿[^?]*\?) ([^\n?]+), \?$/.exec(texto);
  return m ? { pregunta: m[1]!, terminos: m[2]!.split(', ') } : null;
}

/**
 * «¿Qué palabra va primera…? TABLA, GUANTE, MAREA» → pregunta y palabras, para pintarlas en fichas
 * (prototipo pregunta-v2). Solo listas de palabras en mayúsculas; si no encaja, null.
 */
export function partirDatos(texto: string): { pregunta: string; datos: string[] } | null {
  const m = /^(¿[^?]*\?) ([^\n?]+)$/.exec(texto);
  const datos = m?.[2]!.split(', ');
  return datos && datos.length > 1 && datos.every((d) => /^[A-ZÁÉÍÓÚÜÑ]+$/.test(d))
    ? { pregunta: m![1]!, datos }
    : null;
}

/** Enunciado en su tarjeta de papel (guía, sección 6; nunca cristal), con sus figuras si las tiene. */
export function Pregunta({ item }: { item: Item }) {
  // Ancho real del interior de la tarjeta: las figuras nunca se salen, esté donde esté.
  const [ancho, setAncho] = useState(0);
  const draw = registry[item.type].generator.draw;
  const stem = draw?.stem(item.stem);
  const n = stem?.drawings.length ?? 0;
  const termino = Math.min(tokens.size.figureOption, (ancho - n * tokens.spacing.xs) / (n + 1));
  const serie = draw ? null : partirSerie(item.stem.text);
  const lista = draw || serie ? null : partirDatos(item.stem.text);
  const datos = draw || serie || lista ? null : datosDe(item);
  return (
    <View
      style={styles.card}
      onLayout={(e) => setAncho(e.nativeEvent.layout.width - 2 * tokens.spacing.xl)}
    >
      <Enunciado texto={serie?.pregunta ?? lista?.pregunta ?? datos?.pregunta ?? item.stem.text} />
      {datos && (
        // El lector de pantalla oye el enunciado completo del motor.
        <View accessible accessibilityLabel={item.stem.text}>
          {datos.bloque}
        </View>
      )}
      {lista && (
        <View style={styles.casillas} accessible accessibilityLabel={lista.datos.join(', ')}>
          {lista.datos.map((d) => (
            <View key={d} style={styles.ficha}>
              <Text variant="timer" maxFontSizeMultiplier={1.4}>
                {d}
              </Text>
            </View>
          ))}
        </View>
      )}
      {serie && (
        <View
          style={styles.casillas}
          accessible
          accessibilityLabel={`Serie: ${serie.terminos.join(', ')}, y una casilla vacía`}
        >
          {serie.terminos.map((t, i) => (
            <View key={i} style={styles.casilla}>
              <Text variant="questionTitle" maxFontSizeMultiplier={1.4}>
                {t}
              </Text>
            </View>
          ))}
          <View style={[styles.casilla, styles.hueco]}>
            <Text variant="questionTitle" color="graphite" maxFontSizeMultiplier={1.4}>
              ?
            </Text>
          </View>
        </View>
      )}
      {stem && ancho > 0 && n === 1 && (
        <View style={styles.center}>
          <Figure
            drawing={stem.drawings[0]!}
            size={Math.min(ancho, tokens.size.figureStem)}
            label={stem.alt}
          />
        </View>
      )}
      {stem && ancho > 0 && n > 1 && (
        // Serie de figuras en una fila con la casilla «?» al final, como las series numéricas.
        <View style={styles.row} accessible accessibilityRole="image" accessibilityLabel={stem.alt}>
          {stem.drawings.map((d, i) => (
            <Figure key={i} drawing={d} size={termino} />
          ))}
          <View style={[styles.hueco, { width: termino, height: termino }]}>
            <Text variant="questionTitle" color="graphite" maxFontSizeMultiplier={1}>
              ?
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}

/** La palabra clave entre «» va subrayada (prototipo pregunta-verbal); el lector de pantalla lee el texto tal cual. */
function Enunciado({ texto }: { texto: string }) {
  const partes = texto.split(/«([^»]+)»/);
  if (partes.length === 1) return <Text variant="questionTitle">{texto}</Text>;
  return (
    <Text variant="questionTitle" accessibilityLabel={texto}>
      {partes.map((p, i) =>
        i % 2 === 1 ? (
          <Text key={i} variant="questionTitle" style={styles.clave}>
            {p}
          </Text>
        ) : (
          p
        ),
      )}
    </Text>
  );
}

export const cardStyle = {
  padding: tokens.spacing.xl,
  backgroundColor: tokens.color.paperCard,
  borderRadius: tokens.radius.card,
  borderWidth: tokens.border.hairline,
  borderColor: tokens.color.line,
} as const;

const styles = StyleSheet.create({
  card: { ...cardStyle, gap: tokens.spacing.l },
  center: { alignItems: 'center' },
  row: { flexDirection: 'row', gap: tokens.spacing.xs },
  clave: { backgroundColor: tokens.color.highlighter },
  casillas: { flexDirection: 'row', flexWrap: 'wrap', gap: tokens.spacing.xs },
  // SeriesTile (guía §5): radio 12, borde tinta 1,5; la incógnita, discontinua.
  casilla: {
    minWidth: tokens.size.touchMin,
    minHeight: tokens.size.touchMin + tokens.spacing.s,
    paddingHorizontal: tokens.spacing.s,
    borderRadius: tokens.radius.tile,
    borderWidth: tokens.border.default,
    borderColor: tokens.color.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ficha: {
    minHeight: tokens.size.touchMin,
    paddingHorizontal: tokens.spacing.s,
    borderRadius: tokens.radius.tile,
    borderWidth: tokens.border.hairline,
    borderColor: tokens.color.line,
    backgroundColor: tokens.color.white,
    justifyContent: 'center',
  },
  hueco: {
    borderRadius: tokens.radius.tile,
    borderWidth: tokens.border.default,
    borderColor: tokens.color.ink,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
