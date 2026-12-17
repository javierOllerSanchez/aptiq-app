import { tokens } from '@aptiq/tokens';
import { AchievementGrid, Text } from '@aptiq/ui';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useStore } from '@/data/provider';
import type { Hito } from '@/progress/hitos';
import { leerLogros } from '@/progress/logros';

/** Logros en Cuenta (prototipo `cuenta-logros.html`, 2026-12-17): cuántos llevas y sus medallas. */
export function Logros() {
  const store = useStore();
  const [lista, setLista] = useState<Hito[] | null>(null);
  useFocusEffect(
    useCallback(() => {
      leerLogros(store).then((r) => setLista(r.lista));
    }, [store]),
  );
  if (!lista) return null;
  const hechos = lista.filter((h) => h.conseguido).length;
  return (
    <View style={styles.seccion}>
      <View style={styles.cabecera}>
        <Text variant="label" color="graphite" accessibilityRole="header">
          Logros
        </Text>
        <Text variant="label" color="graphite">
          {hechos} de {lista.length}
        </Text>
      </View>
      <View style={styles.carta}>
        <AchievementGrid logros={lista} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  seccion: { gap: tokens.spacing.m },
  cabecera: { flexDirection: 'row', justifyContent: 'space-between' },
  carta: {
    paddingVertical: tokens.spacing.xl,
    paddingHorizontal: tokens.spacing.m,
    backgroundColor: tokens.color.paperCard,
    borderRadius: tokens.radius.card,
    borderWidth: tokens.border.hairline,
    borderColor: tokens.color.line,
  },
});
