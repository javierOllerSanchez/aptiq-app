import { tokens } from '@aptiq/tokens';
import { IconButton, Logo, PaperBackground, Stamp, Text } from '@aptiq/ui';
import * as Sharing from 'expo-sharing';
import { type ComponentRef, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { track } from '@/analytics/analytics';
import { useStore } from '@/data/provider';
import { formatNota } from '@/practice/run';

/** Ancho de la imagen que se comparte (formato vertical para historias y chats). */
const ANCHO = 360;

/**
 * Botón «Compartir resultado» (CRE-01): pinta fuera de la pantalla una tarjeta con la nota, el sello
 * APTO y la marca, la convierte en imagen y abre el menú del sistema. Sin datos personales.
 */
export function CompartirResultado({
  puntos,
  maxima,
  supera,
}: {
  puntos: number;
  maxima: number;
  supera: boolean;
}) {
  const store = useStore();
  const tarjeta = useRef<ComponentRef<typeof View>>(null);
  const [ocupado, setOcupado] = useState(false);

  const compartir = async () => {
    if (ocupado || !tarjeta.current) return;
    setOcupado(true);
    try {
      const uri = await captureRef(tarjeta, { format: 'png', quality: 1, result: 'tmpfile' });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'image/png',
          dialogTitle: 'Compartir resultado',
        });
        void track(store, 'resultado_compartido');
      }
    } catch {
      // shortcut: si falla la captura o se cancela, no se avisa; se reintenta pulsando otra vez.
    } finally {
      setOcupado(false);
    }
  };

  return (
    <>
      <IconButton icon="share" label="Compartir resultado" onPress={compartir} bordered={false} />
      {/* Fuera de la pantalla y fuera del lector: solo existe para hacer la imagen. */}
      <View
        style={styles.fuera}
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <View ref={tarjeta} collapsable={false} style={styles.tarjeta}>
          <PaperBackground style={styles.papel}>
            <Logo />
            <View style={styles.centro}>
              <Text variant="label" color="graphite">
                Simulacro · Guardia Civil
              </Text>
              <View style={styles.nota}>
                <Text variant="scoreNumber">{formatNota(puntos)}</Text>
                <Text variant="questionTitle" color="graphite">
                  / {maxima}
                </Text>
              </View>
              {supera && <Stamp label="Apto" />}
            </View>
            <Text variant="questionTitle">Saca tu apto.</Text>
          </PaperBackground>
        </View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  fuera: { position: 'absolute', left: -ANCHO * 3, top: 0 },
  tarjeta: { width: ANCHO, height: ANCHO * (16 / 9) },
  papel: {
    paddingTop: tokens.spacing.xxl * 2,
    paddingBottom: tokens.spacing.xxl * 2,
    justifyContent: 'space-between',
  },
  centro: { alignItems: 'center', gap: tokens.spacing.l },
  nota: { flexDirection: 'row', alignItems: 'baseline', gap: tokens.spacing.s },
});
