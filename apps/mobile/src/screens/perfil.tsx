import { tokens } from '@aptiq/tokens';
import {
  Avatar,
  Button,
  GlassCard,
  Icon,
  type IconName,
  PressScale,
  Sheet,
  Text,
  textStyle,
} from '@aptiq/ui';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { AccessibilityInfo, StyleSheet, TextInput, View } from 'react-native';

import { useStore } from '@/data/provider';
import { borrarFoto, elegirFoto, type Origen, rutaFoto } from '@/perfil/foto';
import {
  errorUsuario,
  guardarPerfil,
  leerPerfil,
  limpiarNombre,
  limpiarUsuario,
  NOMBRE_MAX,
  type Perfil,
  USUARIO_MAX,
} from '@/perfil/perfil';

const VACIO: Perfil = { nombre: '', usuario: '', foto: '' };

/**
 * Ficha de Cuenta, opción A del prototipo `cuenta-perfil.html` (2026-12-19): foto, nombre,
 * @usuario y etiquetas. Al tocar la foto se abre la hoja para editar el perfil.
 */
export function FichaPerfil({ premium }: { premium: boolean }) {
  const store = useStore();
  const [perfil, setPerfil] = useState<Perfil>(VACIO);
  const [editando, setEditando] = useState(false);
  useFocusEffect(
    useCallback(() => {
      leerPerfil(store).then(setPerfil);
    }, [store]),
  );
  const conNombre = perfil.nombre !== '';
  return (
    <GlassCard style={styles.ficha}>
      <PressScale
        accessibilityRole="button"
        accessibilityLabel="Editar perfil: foto, nombre y usuario"
        onPress={() => setEditando(true)}
      >
        <Avatar size={tokens.size.avatar} foto={rutaFoto(perfil.foto)} />
        <View style={styles.lapiz}>
          <Icon
            name="pencil"
            color="paperCard"
            size={tokens.size.avatarEdit / 2}
            strokeWidth={2.4}
          />
        </View>
      </PressScale>
      <View style={styles.flex}>
        <Text variant="questionTitle" numberOfLines={1}>
          {conNombre ? perfil.nombre : 'Tu perfil'}
        </Text>
        {conNombre && perfil.usuario !== '' ? (
          <Text variant="formula" color="graphiteStrong" numberOfLines={1}>
            @{perfil.usuario}
          </Text>
        ) : (
          !conNombre && (
            <Text variant="caption" color="graphiteStrong">
              Pon tu nombre y tu usuario
            </Text>
          )
        )}
        <View style={styles.chips}>
          <Chip>Guardia Civil</Chip>
          <Chip destacado={premium}>{premium ? 'Premium' : 'Plan gratuito'}</Chip>
        </View>
      </View>
      <EditarPerfil
        visible={editando}
        perfil={perfil}
        onClose={() => setEditando(false)}
        onGuardado={setPerfil}
      />
    </GlassCard>
  );
}

function Chip({ children, destacado = false }: { children: string; destacado?: boolean }) {
  return (
    <View style={[styles.chip, destacado && styles.chipDestacado]}>
      <Text variant="label" maxFontSizeMultiplier={1.2}>
        {children}
      </Text>
    </View>
  );
}

const AVISO_PERMISO = 'Sin permiso para la cámara. Puedes darlo en los ajustes del móvil.';

/**
 * Hoja para editar el perfil. Hoy todo se queda en el móvil (y nombre y usuario en tu copia de
 * la nube); se usará en el ranking cuando llegue.
 */
function EditarPerfil({
  visible,
  perfil,
  onClose,
  onGuardado,
}: {
  visible: boolean;
  perfil: Perfil;
  onClose: () => void;
  onGuardado: (p: Perfil) => void;
}) {
  const store = useStore();
  const [borrador, setBorrador] = useState(perfil);
  const [abierta, setAbierta] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);
  // Al abrir, el borrador parte de lo guardado.
  if (visible && !abierta) {
    setAbierta(true);
    setBorrador(perfil);
    setAviso(null);
  }
  if (!visible && abierta) setAbierta(false);

  const error = errorUsuario(borrador.usuario);

  const foto = async (origen: Origen) => {
    setAviso(null);
    setCargando(true);
    // Se borra la foto anterior solo si no es la guardada (al cancelar, la guardada sigue).
    const anterior = borrador.foto !== perfil.foto ? borrador.foto : '';
    const r = await elegirFoto(origen, anterior).catch(() => null);
    setCargando(false);
    if (r?.ok) setBorrador((b) => ({ ...b, foto: r.archivo }));
    else if (r?.motivo === 'permiso') {
      setAviso(AVISO_PERMISO);
      AccessibilityInfo.announceForAccessibility(AVISO_PERMISO);
    }
  };

  const usarOposicion = () => {
    if (borrador.foto !== perfil.foto) borrarFoto(borrador.foto);
    setBorrador((b) => ({ ...b, foto: '' }));
  };

  const cerrar = () => {
    // Una foto elegida y no guardada no se queda ocupando espacio.
    if (borrador.foto !== perfil.foto) borrarFoto(borrador.foto);
    onClose();
  };

  const guardar = async () => {
    const final = {
      nombre: limpiarNombre(borrador.nombre),
      usuario: limpiarUsuario(borrador.usuario),
      foto: borrador.foto,
    };
    await guardarPerfil(store, perfil, final);
    if (final.foto !== perfil.foto) borrarFoto(perfil.foto);
    onGuardado(final);
    onClose();
  };

  const propia = rutaFoto(borrador.foto);
  return (
    <Sheet visible={visible} onClose={cerrar} title="Tu perfil">
      <View style={styles.hoja}>
        <View style={styles.centro}>
          <Avatar size={tokens.size.avatarLarge} foto={propia} />
        </View>
        <View style={styles.opciones}>
          <OpcionFoto
            etiqueta="Guardia Civil"
            elegida={!propia}
            onPress={usarOposicion}
            accesible="Usar la foto de Guardia Civil"
          >
            <Avatar size={tokens.size.avatarChoice - tokens.spacing.s} />
          </OpcionFoto>
          <OpcionFoto
            etiqueta="Galería"
            icono="galeria"
            onPress={() => foto('galeria')}
            accesible="Elegir una foto de la galería"
            desactivada={cargando}
          />
          <OpcionFoto
            etiqueta="Cámara"
            icono="camera"
            onPress={() => foto('camara')}
            accesible="Hacer una foto con la cámara"
            desactivada={cargando}
          />
        </View>
        {aviso && (
          <Text variant="caption" color="sealText" style={styles.textoCentro}>
            {aviso}
          </Text>
        )}

        <View style={styles.campo}>
          <Text variant="label" color="graphite">
            Nombre
          </Text>
          <TextInput
            value={borrador.nombre}
            onChangeText={(t) => setBorrador((b) => ({ ...b, nombre: t }))}
            placeholder="Cómo quieres que te vean"
            placeholderTextColor={tokens.color.graphite}
            maxLength={NOMBRE_MAX}
            autoCapitalize="words"
            autoComplete="name"
            textContentType="name"
            returnKeyType="next"
            accessibilityLabel="Nombre"
            style={[textStyle('body'), styles.input]}
          />
        </View>
        <View style={styles.campo}>
          <Text variant="label" color="graphite">
            Usuario
          </Text>
          <View style={[styles.input, styles.usuario, error !== null && styles.inputError]}>
            <Text variant="formula" color="graphiteStrong">
              @
            </Text>
            <TextInput
              value={borrador.usuario}
              onChangeText={(t) => setBorrador((b) => ({ ...b, usuario: limpiarUsuario(t) }))}
              placeholder="tu_usuario"
              placeholderTextColor={tokens.color.graphite}
              maxLength={USUARIO_MAX}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="username"
              textContentType="username"
              returnKeyType="done"
              accessibilityLabel="Usuario"
              accessibilityHint="Letras, números y guion bajo"
              style={[textStyle('body'), styles.flex, styles.sinBorde]}
            />
          </View>
          <Text
            variant="caption"
            color={error ? 'sealText' : 'graphiteStrong'}
            accessibilityLiveRegion="polite"
          >
            {error ?? 'Letras, números y «_». Se usará en el ranking cuando llegue.'}
          </Text>
        </View>
        <Button label="Guardar" onPress={guardar} disabled={error !== null || cargando} />
      </View>
    </Sheet>
  );
}

function OpcionFoto({
  etiqueta,
  icono,
  elegida = false,
  desactivada = false,
  accesible,
  onPress,
  children,
}: {
  etiqueta: string;
  icono?: IconName;
  elegida?: boolean;
  desactivada?: boolean;
  accesible: string;
  onPress: () => void;
  children?: React.ReactNode;
}) {
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={accesible}
      accessibilityState={{ selected: elegida, disabled: desactivada }}
      disabled={desactivada}
      onPress={onPress}
      style={styles.opcion}
    >
      <View style={[styles.circulo, elegida && styles.circuloElegido]}>
        {icono ? <Icon name={icono} /> : children}
      </View>
      <Text variant="caption" color="graphiteStrong" numberOfLines={1}>
        {etiqueta}
      </Text>
    </PressScale>
  );
}

const { border, color, radius, size, spacing } = tokens;
const styles = StyleSheet.create({
  flex: { flex: 1 },
  ficha: { flexDirection: 'row', alignItems: 'center', gap: spacing.l },
  lapiz: {
    position: 'absolute',
    right: -border.selected,
    bottom: -border.selected,
    width: size.avatarEdit,
    height: size.avatarEdit,
    borderRadius: radius.pill,
    backgroundColor: color.ink,
    borderWidth: border.selected,
    borderColor: color.paperCard,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: spacing.s },
  chip: {
    paddingHorizontal: spacing.s,
    paddingVertical: spacing.xs / 2,
    borderRadius: radius.pill,
    borderWidth: border.default,
    borderColor: color.ink,
  },
  chipDestacado: { backgroundColor: color.highlighter },
  hoja: { gap: spacing.l },
  centro: { alignItems: 'center' },
  textoCentro: { textAlign: 'center' },
  opciones: { flexDirection: 'row', justifyContent: 'center', gap: spacing.l },
  opcion: { alignItems: 'center', gap: spacing.xs, minWidth: size.avatarChoice + spacing.s },
  circulo: {
    width: size.avatarChoice,
    height: size.avatarChoice,
    borderRadius: radius.pill,
    borderWidth: border.default,
    borderColor: color.line,
    backgroundColor: color.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circuloElegido: { borderWidth: border.selected, borderColor: color.ink },
  campo: { gap: spacing.xs },
  input: {
    minHeight: size.buttonHeight,
    borderWidth: border.default,
    borderColor: color.line,
    borderRadius: radius.button,
    paddingHorizontal: spacing.l,
    backgroundColor: color.white,
    color: color.ink,
  },
  inputError: { borderColor: color.sealText },
  usuario: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs / 2 },
  sinBorde: { color: color.ink, paddingVertical: 0 },
});
