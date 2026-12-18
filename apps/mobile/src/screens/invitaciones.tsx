import { tokens } from '@aptiq/tokens';
import { Button, ListRow, SettingsGroup, Sheet, Text, textStyle } from '@aptiq/ui';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { AccessibilityInfo, Platform, Share, StyleSheet, TextInput, View } from 'react-native';

import { AUTH_MESSAGES } from '@/auth/messages';
import { useAuth } from '@/auth/provider';
import { useStore } from '@/data/provider';
import {
  AJUSTE_INVITACION,
  type EstadoInvitacion,
  estadoGuardado,
  guardarCodigo,
  mensajeInvitacion,
  normalizarCodigo,
  sigueAbierta,
  textoEstado,
} from '@/invitaciones/invitaciones';

const anunciar = (set: (t: string) => void, texto: string) => {
  set(texto);
  if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(texto);
};

/**
 * Hoja para escribir un código de invitación (CRE-03). Con cuenta se comprueba al momento; sin
 * cuenta (onboarding) solo se revisa la forma y se guarda hasta que la persona cree su cuenta.
 */
export function UsarCodigo({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { auth, session } = useAuth();
  const store = useStore();
  const [texto, setTexto] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const usar = async () => {
    if (enviando) return;
    const codigo = normalizarCodigo(texto);
    if (!codigo) return anunciar(setError, 'Revisa el código: tiene la forma APTIQ-7KQ2.');
    setError(null);
    if (!auth || !session) {
      await guardarCodigo(store, codigo, null);
      return onClose();
    }
    setEnviando(true);
    const r = await auth.usarInvitacion(codigo);
    setEnviando(false);
    if (!r.ok) return anunciar(setError, AUTH_MESSAGES[r.error]);
    // Un código que no vale no se guarda: el anterior, si había, sigue en pie.
    if (r.estado === 'no_existe' || r.estado === 'propio' || r.estado === 'otro') {
      return anunciar(setError, textoEstado(r.estado, true));
    }
    await guardarCodigo(store, codigo, r.estado);
    onClose();
  };

  return (
    <Sheet visible={visible} onClose={onClose} title="Código de invitación">
      <View style={styles.hoja}>
        <Text color="graphiteStrong">
          Cuando hagas el test de nivel y tu primera Sesión de hoy, tú y quien te invitó recibís 1
          día de Premium.
        </Text>
        <View style={styles.campo}>
          <TextInput
            value={texto}
            onChangeText={setTexto}
            onSubmitEditing={usar}
            placeholder="APTIQ-7KQ2"
            placeholderTextColor={tokens.color.graphite}
            autoCapitalize="characters"
            autoCorrect={false}
            autoComplete="off"
            returnKeyType="done"
            maxLength={16}
            accessibilityLabel="Código de invitación"
            style={[textStyle('body'), styles.input]}
          />
          {error && (
            <Text color="sealText" accessibilityLiveRegion="polite" accessibilityRole="alert">
              {error}
            </Text>
          )}
        </View>
        <Button
          label={enviando ? 'Comprobando…' : 'Usar código'}
          onPress={usar}
          disabled={enviando || !texto.trim()}
        />
      </View>
    </Sheet>
  );
}

/** Grupo «Invitaciones» de Cuenta: el código propio para compartir y el que te dieron. */
export function Invitaciones() {
  const { auth, session } = useAuth();
  const store = useStore();
  const conCuenta = !!auth && !!session;
  const [usado, setUsado] = useState<{ codigo: string; estado: EstadoInvitacion | null } | null>(
    null,
  );
  const [usando, setUsando] = useState(false);
  const [compartir, setCompartir] = useState(false);

  const leer = useCallback(() => {
    Promise.all([store.getSetting(AJUSTE_INVITACION), estadoGuardado(store)]).then(
      ([codigo, estado]) => setUsado(codigo ? { codigo, estado } : null),
    );
  }, [store]);
  useFocusEffect(leer);

  const abierta = sigueAbierta(usado?.estado ?? null);
  return (
    <>
      <SettingsGroup>
        {conCuenta && (
          <ListRow
            icon="share"
            label="Invita a un amigo"
            detail="1 día de Premium para cada uno"
            onPress={() => setCompartir(true)}
          />
        )}
        <ListRow
          icon="star"
          label={usado ? `Código ${usado.codigo}` : 'Tengo un código'}
          detail={
            usado
              ? textoEstado(usado.estado ?? 'pendiente', conCuenta)
              : 'De quien te invitó a Aptiq'
          }
          plain={!abierta}
          onPress={abierta ? () => setUsando(true) : undefined}
        />
      </SettingsGroup>
      <UsarCodigo
        visible={usando}
        onClose={() => {
          setUsando(false);
          leer();
        }}
      />
      {conCuenta && <CompartirCodigo visible={compartir} onClose={() => setCompartir(false)} />}
    </>
  );
}

function CompartirCodigo({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { auth } = useAuth();
  const [codigo, setCodigo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Se pide al abrir la hoja (y otra vez si la primera falló por la red).
  const pedir = useCallback(() => {
    if (!auth || codigo) return;
    auth.codigoInvitacion().then((r) => {
      if (r.ok) setCodigo(r.codigo);
      else anunciar(setError, AUTH_MESSAGES[r.error]);
    });
  }, [auth, codigo]);
  useEffect(() => {
    if (visible) pedir();
  }, [visible, pedir]);

  const enviar = () => {
    if (!codigo) return;
    Share.share({
      message: mensajeInvitacion(codigo, process.env.EXPO_PUBLIC_WEB_URL ?? null),
    }).catch(() => {});
  };

  return (
    <Sheet visible={visible} onClose={onClose} title="Invita a un amigo">
      <View style={styles.hoja}>
        <Text color="graphiteStrong">
          Cuando tu amigo use tu código, haga el test de nivel y su primera Sesión de hoy, los dos
          recibís 1 día de Premium.
        </Text>
        <View
          style={styles.codigo}
          accessible
          accessibilityLabel={
            codigo ? `Tu código: ${codigo.split('').join(' ')}` : 'Cargando tu código'
          }
        >
          <Text variant="label" color="graphite">
            Tu código
          </Text>
          <Text variant="questionTitle" selectable>
            {codigo ?? '…'}
          </Text>
        </View>
        {error && (
          <Text color="sealText" accessibilityLiveRegion="polite" accessibilityRole="alert">
            {error}
          </Text>
        )}
        {error ? (
          <Button
            label="Reintentar"
            onPress={() => {
              setError(null);
              pedir();
            }}
          />
        ) : (
          <Button label="Compartir invitación" onPress={enviar} disabled={!codigo} />
        )}
        <Text variant="caption" color="graphite">
          Hasta 7 días de regalo al año.
        </Text>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  hoja: { gap: tokens.spacing.m },
  campo: { gap: tokens.spacing.s },
  input: {
    minHeight: tokens.size.buttonHeight,
    borderWidth: tokens.border.default,
    borderColor: tokens.color.ink,
    borderRadius: tokens.radius.button,
    paddingHorizontal: tokens.spacing.l,
    backgroundColor: tokens.color.white,
    color: tokens.color.ink,
  },
  codigo: {
    alignItems: 'center',
    gap: tokens.spacing.xs,
    paddingVertical: tokens.spacing.l,
    borderRadius: tokens.radius.option,
    backgroundColor: tokens.color.paperCard,
  },
});
