import { tokens } from '@aptiq/tokens';
import {
  Button,
  IconButton,
  ListRow,
  PaperBackground,
  SettingsGroup,
  Sheet,
  Text,
  textStyle,
  withAlpha,
} from '@aptiq/ui';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { AccessibilityInfo, Platform, Share, StyleSheet, TextInput, View } from 'react-native';

import { AUTH_MESSAGES } from '@/auth/messages';
import { useAuth } from '@/auth/provider';
import { useStore } from '@/data/provider';
import {
  AJUSTE_COMPANEROS,
  AJUSTE_COMPARTIDA,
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
/**
 * Tu código de invitación (CRE-03): lo pide al servidor, guarda cuántos compañeros empezaron con
 * él (logros) y lo comparte. Al compartir, el icono de invitar pierde el punto rojo.
 */
export function useMiCodigo(activo: boolean) {
  const { auth } = useAuth();
  const store = useStore();
  const [codigo, setCodigo] = useState<string | null>(null);
  const [companeros, setCompaneros] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const pedir = useCallback(() => {
    if (!auth || codigo) return;
    auth.codigoInvitacion().then((r) => {
      if (!r.ok) return anunciar(setError, AUTH_MESSAGES[r.error]);
      setCodigo(r.codigo);
      if (r.companeros !== null) {
        setCompaneros(r.companeros);
        void store.setSetting(AJUSTE_COMPANEROS, String(r.companeros));
      }
    });
  }, [auth, codigo, store]);
  useEffect(() => {
    if (activo) pedir();
  }, [activo, pedir]);

  const compartir = useCallback(() => {
    if (!codigo) return;
    Share.share({ message: mensajeInvitacion(codigo, process.env.EXPO_PUBLIC_WEB_URL ?? null) })
      .then((r) => {
        if (r.action === Share.sharedAction) void store.setSetting(AJUSTE_COMPARTIDA, '1');
      })
      .catch(() => {});
  }, [codigo, store]);

  const reintentar = () => {
    setError(null);
    pedir();
  };
  return { codigo, companeros, error, reintentar, compartir };
}

/**
 * Pantalla Invitar (prototipo `cuenta-invitar.html`, 2026-12-18), desde el icono de Cuenta: tu
 * código, compartirlo, cuántos compañeros han empezado y «Tengo un código».
 */
export function Invitar() {
  const { auth, session } = useAuth();
  const store = useStore();
  const conCuenta = !!auth && !!session;
  const mio = useMiCodigo(conCuenta);
  const [usado, setUsado] = useState<{ codigo: string; estado: EstadoInvitacion | null } | null>(
    null,
  );
  const [usando, setUsando] = useState(false);

  const leer = useCallback(() => {
    Promise.all([store.getSetting(AJUSTE_INVITACION), estadoGuardado(store)]).then(
      ([codigo, estado]) => setUsado(codigo ? { codigo, estado } : null),
    );
  }, [store]);
  useFocusEffect(leer);

  const abierta = sigueAbierta(usado?.estado ?? null);
  return (
    <PaperBackground scroll style={styles.pantalla}>
      <BarraVolver titulo="Invitar" />
      {conCuenta ? (
        <View style={styles.carta}>
          <Text variant="label" color="graphite">
            Tu código
          </Text>
          <View
            style={styles.codigo}
            accessible
            accessibilityLabel={
              mio.codigo ? `Tu código: ${mio.codigo.split('').join(' ')}` : 'Cargando tu código'
            }
          >
            <Text variant="code" selectable>
              {mio.codigo ?? '…'}
            </Text>
          </View>
          <Text color="graphiteStrong">
            Cuando tu compañero use tu código, haga el test de nivel y su primera Sesión de hoy,{' '}
            <Text variant="bodyStrong">cada uno tiene 1 día de Premium</Text>.
          </Text>
          {mio.error && (
            <Text color="sealText" accessibilityLiveRegion="polite" accessibilityRole="alert">
              {mio.error}
            </Text>
          )}
          {mio.error ? (
            <Button label="Reintentar" onPress={mio.reintentar} />
          ) : (
            <Button label="Compartir invitación" onPress={mio.compartir} disabled={!mio.codigo} />
          )}
          <Text variant="caption" color="graphite">
            Hasta 7 días de Premium al año.
            {mio.companeros !== null &&
              ` Han empezado con tu código: ${mio.companeros} ${mio.companeros === 1 ? 'compañero' : 'compañeros'}.`}
          </Text>
        </View>
      ) : (
        <Text color="graphiteStrong">
          Para invitar a un compañero, guarda antes tu progreso con tu correo en Cuenta.
        </Text>
      )}
      <View style={styles.seccion}>
        <Text variant="label" color="graphite" accessibilityRole="header">
          ¿Te han invitado?
        </Text>
        <SettingsGroup>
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
      </View>
      <UsarCodigo
        visible={usando}
        onClose={() => {
          setUsando(false);
          leer();
        }}
      />
    </PaperBackground>
  );
}

/** Cabecera de las pantallas que se abren desde Cuenta: «atrás» y título. */
export function BarraVolver({ titulo }: { titulo: string }) {
  return (
    <View style={styles.barra}>
      <IconButton icon="back" label="Volver" onPress={() => router.back()} bordered={false} />
      <Text variant="screenTitle" accessibilityRole="header">
        {titulo}
      </Text>
    </View>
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
    paddingVertical: tokens.spacing.l,
    borderRadius: tokens.radius.button,
    borderWidth: tokens.border.default,
    borderStyle: 'dashed',
    borderColor: withAlpha(tokens.color.ink, tokens.opacity.perforation),
    backgroundColor: tokens.color.paperCard,
  },
  pantalla: { gap: tokens.spacing.l },
  barra: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.spacing.xs,
    marginLeft: -tokens.spacing.m,
  },
  carta: {
    gap: tokens.spacing.m,
    padding: tokens.spacing.xl,
    borderRadius: tokens.radius.card,
    borderWidth: tokens.border.hairline,
    borderColor: tokens.color.line,
    backgroundColor: tokens.color.paperCard,
  },
  seccion: { gap: tokens.spacing.s },
});
