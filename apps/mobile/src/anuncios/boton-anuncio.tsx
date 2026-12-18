import { tokens } from '@aptiq/tokens';
import { Button, Text } from '@aptiq/ui';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';

import { useStore } from '@/data/provider';
import { usePlan } from '@/purchases/provider';

import { apuntarRecompensa, estadoAnuncio, hayAnuncios, verAnuncio } from './anuncios';

const SIN_ANUNCIO = 'Ahora no hay anuncios. Prueba más tarde.';
const SIN_PREMIO = 'El anuncio se cerró antes de terminar. No se ha gastado nada.';

/**
 * Botón voluntario «… con un anuncio» (ADS-01): solo en el plan gratuito y si quedan anuncios
 * (uno por hora, 3 al día). Sin anuncio disponible no se pierde nada.
 */
export function BotonAnuncio({ label, onPremio }: { label: string; onPremio: () => void }) {
  const store = useStore();
  const { plan } = usePlan();
  const [disponible, setDisponible] = useState(false);
  const [viendo, setViendo] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const delante = useRef(false);

  useFocusEffect(
    useCallback(() => {
      delante.current = true;
      estadoAnuncio(store, plan.premium, Date.now()).then((a) => setDisponible(a.disponible));
      return () => {
        delante.current = false;
      };
    }, [store, plan.premium]),
  );

  if (!disponible || !hayAnuncios()) return null;

  async function ver() {
    setViendo(true);
    setAviso(null);
    const r = await verAnuncio(() => delante.current);
    setViendo(false);
    if (r === 'premio') {
      await apuntarRecompensa(store, Date.now());
      setDisponible(false);
      onPremio();
    } else {
      const texto = r === 'sin-anuncio' ? SIN_ANUNCIO : SIN_PREMIO;
      setAviso(texto);
      AccessibilityInfo.announceForAccessibility(texto);
    }
  }

  return (
    <View style={styles.caja}>
      <Button
        label={viendo ? 'Cargando anuncio' : label}
        onPress={ver}
        variant="text"
        disabled={viendo}
      />
      {aviso && (
        <Text variant="caption" color="graphiteStrong" style={styles.centro}>
          {aviso}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  caja: { gap: tokens.spacing.xs },
  centro: { textAlign: 'center' },
});
