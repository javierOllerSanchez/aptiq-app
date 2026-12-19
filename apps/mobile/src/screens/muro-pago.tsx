import { tokens } from '@aptiq/tokens';
import {
  Button,
  Icon,
  IconButton,
  type IconName,
  PaperBackground,
  PressScale,
  Text,
} from '@aptiq/ui';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, useReducedMotion } from 'react-native-reanimated';

import { track } from '@/analytics/analytics';
import { useStore } from '@/data/provider';
import { abrir, urlDe } from '@/legal';
import type { Oferta, Periodo, Resultado } from '@/purchases/api';
import { usePlan } from '@/purchases/provider';
import { Loading } from '@/screens/loading';

const NOMBRES: Record<Periodo, string> = {
  anual: 'Anual',
  mensual: 'Mensual',
  'tres-meses': 'Pase 3 meses',
  'seis-meses': 'Pase 6 meses',
  'doce-meses': 'Pase 12 meses',
};
// El pase de 6 meses va primero y elegido (2026-12-19); el anual y el de 3 meses solo si la tienda aún los ofrece.
const ORDEN: Periodo[] = ['seis-meses', 'doce-meses', 'mensual', 'tres-meses', 'anual'];
const esPase = (o: Oferta) => o.periodo !== 'mensual' && o.periodo !== 'anual';

const MENSAJES: Record<Exclude<Resultado, 'ok'>, string | null> = {
  cancelada: null, // La persona lo ha decidido: no hay nada que explicar.
  pendiente:
    'El pago está pendiente de confirmar en la tienda. Premium se activará cuando se apruebe.',
  'sin-red': 'No hay conexión. Comprueba tu red y vuelve a intentarlo.',
  error: 'No se ha podido completar la compra. No se te ha cobrado nada; vuelve a intentarlo.',
};

// Muro de pago v2, opción A (2026-12-19): ventajas en iconos con dos palabras.
const VENTAJAS: [IconName, string][] = [
  ['ilimitado', 'Sesiones sin límite'],
  ['niveles', 'Niveles 3 a 5'],
  ['repaso', 'Repaso de fallos'],
  ['sinAnuncios', 'Sin anuncios'],
];

const detalleDe = (o: Oferta) =>
  esPase(o)
    ? ['Pago único', o.porMes && `${o.porMes} al mes`].filter(Boolean).join(' · ')
    : o.periodo === 'anual'
      ? o.porMes && `${o.porMes} al mes`
      : 'Se cancela cuando quieras';

/** Un plan: el destacado como billete (precio al mes grande y matriz con el total); el resto, en tarjeta. */
function Plan({
  o,
  on,
  elegir,
  billete = false,
}: {
  o: Oferta;
  on: boolean;
  elegir: (id: string) => void;
  billete?: boolean;
}) {
  const detalle = detalleDe(o);
  const radio = <View style={[styles.radio, on && styles.radioOn]} />;
  const etiqueta = (o.prueba || billete) && (
    <View style={styles.etiqueta}>
      <Text variant="label" color="paperCard">
        {o.prueba ? '7 días gratis' : 'Recomendado'}
      </Text>
    </View>
  );
  return (
    <PressScale
      onPress={() => elegir(o.id)}
      accessibilityRole="radio"
      accessibilityState={{ checked: on }}
      accessibilityLabel={[NOMBRES[o.periodo], o.prueba && '7 días gratis', detalle, o.precio]
        .filter(Boolean)
        .join(', ')}
      style={[billete ? styles.billete : styles.mini, on && styles.elegido]}
    >
      {billete ? (
        <>
          <View style={styles.billeteIzq}>
            {etiqueta}
            <Text variant="bodyStrong">{NOMBRES[o.periodo]}</Text>
            <Text variant="caption" color="graphiteStrong">
              {esPase(o) ? 'Pago único · no se renueva' : detalle}
            </Text>
            <View style={styles.porMes}>
              <Text variant="bigNumber" maxFontSizeMultiplier={1.2}>
                {o.porMes ?? o.precio}
              </Text>
              {o.porMes ? (
                <Text variant="bodyStrong" color="graphiteStrong">
                  al mes
                </Text>
              ) : null}
            </View>
          </View>
          <View style={[styles.matriz, !on && styles.matrizApagada]}>
            <View style={[styles.muesca, styles.muescaArriba, !on && styles.muescaApagada]} />
            <View style={[styles.muesca, styles.muescaAbajo, !on && styles.muescaApagada]} />
            {radio}
            <Text variant="timer">{o.precio}</Text>
            <Text variant="caption" color="graphiteStrong">
              en total
            </Text>
          </View>
        </>
      ) : (
        <>
          <View style={styles.miniCab}>
            <Text variant="bodyStrong" style={styles.flex}>
              {NOMBRES[o.periodo].replace('Pase ', '')}
            </Text>
            {radio}
          </View>
          {etiqueta}
          <Text variant="timer">{o.precio}</Text>
          {detalle ? (
            <Text variant="caption" color="graphiteStrong">
              {detalle}
            </Text>
          ) : null}
        </>
      )}
    </PressScale>
  );
}

/** Muro de pago (PAY-01, PAY-02, PAY-03): se cierra siempre y no bloquea nada de lo ya hecho. */
export function MuroPago() {
  const { api } = usePlan();
  const store = useStore();
  const [ofertas, setOfertas] = useState<Oferta[] | null | 'error'>(null);
  const { plan: planPedido } = useLocalSearchParams<{ plan?: string }>();
  const [elegida, setElegida] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAvisoState] = useState<{ texto: string; error: boolean } | null>(null);
  const [intento, setIntento] = useState(0);
  const reduce = useReducedMotion();

  // accessibilityLiveRegion solo existe en Android: en iPhone se anuncia aparte.
  const setAviso = (texto: string | null, error = true) => {
    setAvisoState(texto ? { texto, error } : null);
    if (texto && Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(texto);
  };

  useEffect(() => {
    track(store, 'muro_visto');
  }, [store]);

  useEffect(() => {
    api
      .ofertas()
      .then((os) => {
        const ordenadas = [...os].sort(
          (a, b) => ORDEN.indexOf(a.periodo) - ORDEN.indexOf(b.periodo),
        );
        setOfertas(ordenadas);
        // Desde la oferta de Inicio llega el pase recomendado para el examen (PAY-04).
        setElegida((ordenadas.find((o) => o.periodo === planPedido) ?? ordenadas[0])?.id ?? null);
      })
      .catch(() => {
        setOfertas('error');
        if (Platform.OS === 'ios')
          AccessibilityInfo.announceForAccessibility('No se pueden cargar los planes ahora mismo.');
      });
  }, [api, intento, planPedido]);

  const cerrar = () => (router.canGoBack() ? router.back() : router.replace('/inicio'));

  const comprar = async () => {
    if (!elegida) return;
    setOcupado(true);
    setAviso(null);
    try {
      const { resultado, plan } = await api.comprar(elegida);
      if (resultado === 'ok' && plan.premium) {
        track(store, 'compra_hecha');
        return cerrar();
      }
      setAviso(
        resultado === 'ok' ? MENSAJES.error : MENSAJES[resultado],
        resultado !== 'pendiente',
      );
    } catch {
      setAviso(MENSAJES['sin-red']);
    } finally {
      setOcupado(false);
    }
  };

  const restaurar = async () => {
    setOcupado(true);
    setAviso(null);
    try {
      const plan = await api.restaurar();
      if (plan.premium) return cerrar();
      setAviso('No hay compras que restaurar con esta cuenta de la tienda.', false);
    } catch {
      setAviso(MENSAJES['sin-red']);
    } finally {
      setOcupado(false);
    }
  };

  if (ofertas === null) return <Loading />;
  // Entrada escalonada corta; con «reducir movimiento», solo fundido.
  const entra = (n: number) =>
    (reduce ? FadeIn : FadeInDown)
      .duration(tokens.motion.durationSlow)
      .delay((n * tokens.motion.durationFast) / 3);
  const actual = ofertas === 'error' ? undefined : ofertas.find((o) => o.id === elegida);

  return (
    <PaperBackground scroll style={styles.content}>
      <View style={styles.cabecera}>
        <Text variant="label" color="graphite">
          Aptiq Premium
        </Text>
        <IconButton
          icon="cross"
          label="Cerrar, seguir con el plan gratuito"
          onPress={cerrar}
          bordered={false}
        />
      </View>
      <Animated.View entering={entra(0)}>
        <Text variant="screenTitle" accessibilityRole="header">
          Hasta el examen, sin límites
        </Text>
      </Animated.View>
      <Animated.View entering={entra(1)} style={styles.ventajas}>
        {VENTAJAS.map(([icono, texto]) => (
          <View key={texto} style={styles.ventaja} accessible>
            <View style={styles.ventajaIcono}>
              <Icon name={icono} color="paperCard" />
            </View>
            <Text variant="caption" weight={600} style={styles.centro}>
              {texto}
            </Text>
          </View>
        ))}
      </Animated.View>

      {ofertas === 'error' || ofertas.length === 0 ? (
        <>
          <Text color="graphiteStrong" accessibilityLiveRegion="polite" accessibilityRole="alert">
            No se pueden cargar los planes ahora mismo. Comprueba tu conexión.
          </Text>
          <Button
            label="Reintentar"
            onPress={() => {
              setOfertas(null);
              setIntento((n) => n + 1);
            }}
          />
        </>
      ) : (
        <Animated.View
          entering={entra(2)}
          accessibilityRole="radiogroup"
          accessibilityLabel="Plan"
          style={styles.opciones}
        >
          {/* Opción A (prototipo muro-pago-v2): el primero, en billete; los demás, en tarjetas. */}
          <Plan o={ofertas[0]!} on={ofertas[0]!.id === elegida} elegir={setElegida} billete />
          <View style={styles.dos}>
            {ofertas.slice(1).map((o) => (
              <Plan key={o.id} o={o} on={o.id === elegida} elegir={setElegida} />
            ))}
          </View>
        </Animated.View>
      )}

      {aviso && (
        <Text
          color={aviso.error ? 'sealText' : 'graphiteStrong'}
          accessibilityLiveRegion="polite"
          accessibilityRole="alert"
        >
          {aviso.texto}
        </Text>
      )}
      {/* Sin planes, el único protagonista es «Reintentar»: no se enseña un botón muerto. */}
      {ofertas !== 'error' && ofertas.length > 0 && (
        <Button
          label={actual?.prueba ? 'Probar 7 días gratis' : `Continuar · ${actual?.precio ?? ''}`}
          onPress={comprar}
          disabled={!actual || ocupado}
        />
      )}
      {actual && (
        <Text variant="caption" color="graphite" style={styles.centro}>
          {esPase(actual)
            ? 'Pago único. No se renueva: al acabar vuelves al plan gratis sin perder nada.'
            : `${actual.prueba ? `Tras 7 días gratis, ${actual.precio} al año.` : `${actual.precio} ${actual.periodo === 'anual' ? 'al año' : 'al mes'}.`} Se renueva salvo que lo canceles en la tienda 24 horas antes.`}
        </Text>
      )}
      <EnlacesLegales restaurar={restaurar} ocupado={ocupado} />
    </PaperBackground>
  );
}

/** Términos y privacidad al pie (Apple, norma 3.1.2). Prototipo aprobado: docs/prototipos/muro-pago.html. */
function EnlacesLegales({ restaurar, ocupado }: { restaurar: () => void; ocupado: boolean }) {
  const enlaces = [
    { label: 'Términos de uso', url: urlDe('terminos') },
    { label: 'Privacidad', url: urlDe('privacidad') },
  ].filter((e): e is { label: string; url: string } => e.url !== null);
  return (
    <View style={styles.legales}>
      <Pressable
        onPress={restaurar}
        disabled={ocupado}
        accessibilityRole="button"
        accessibilityLabel="Restaurar compras"
        accessibilityState={{ disabled: ocupado }}
        style={({ pressed }) => [styles.enlace, pressed && styles.enlacePulsado]}
      >
        <Text variant="caption" weight={600} style={styles.subrayado}>
          Restaurar
        </Text>
      </Pressable>
      {enlaces.map((e) => (
        <View key={e.label} style={styles.legal}>
          <Text
            variant="caption"
            color="graphite"
            importantForAccessibility="no"
            accessibilityElementsHidden
          >
            ·
          </Text>
          <Pressable
            onPress={() => abrir(e.url)}
            accessibilityRole="link"
            style={({ pressed }) => [styles.enlace, pressed && styles.enlacePulsado]}
          >
            <Text variant="caption" weight={600} style={styles.subrayado}>
              {e.label}
            </Text>
          </Pressable>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  legales: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  legal: { flexDirection: 'row', alignItems: 'center' },
  enlace: {
    minHeight: tokens.size.touchMin,
    justifyContent: 'center',
    paddingHorizontal: tokens.spacing.s,
  },
  enlacePulsado: { opacity: tokens.opacity.pressed },
  subrayado: { textDecorationLine: 'underline' },
  content: { gap: tokens.spacing.l, paddingBottom: tokens.spacing.xxl },
  cabecera: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: tokens.size.touchMin,
  },
  cerrar: {
    width: tokens.size.touchMin,
    height: tokens.size.touchMin,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -tokens.spacing.m,
  },
  ventajas: { flexDirection: 'row', gap: tokens.spacing.xs },
  ventaja: { flex: 1, alignItems: 'center', gap: tokens.spacing.xs },
  ventajaIcono: {
    width: tokens.size.buttonHeight - tokens.spacing.xs,
    height: tokens.size.buttonHeight - tokens.spacing.xs,
    borderRadius: tokens.radius.button,
    backgroundColor: tokens.color.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centro: { textAlign: 'center' },
  flex: { flex: 1 },
  opciones: { gap: tokens.spacing.s },
  dos: { flexDirection: 'row', flexWrap: 'wrap', gap: tokens.spacing.s },
  billete: {
    flexDirection: 'row',
    borderRadius: tokens.radius.card,
    borderWidth: tokens.border.default,
    borderColor: tokens.color.line,
    backgroundColor: tokens.color.paperCard,
    overflow: 'hidden',
  },
  billeteIzq: { flex: 1, padding: tokens.spacing.l, gap: tokens.spacing.xs },
  matriz: {
    width: tokens.size.buttonHeight * 2,
    alignItems: 'center',
    justifyContent: 'center',
    gap: tokens.spacing.xs,
    borderLeftWidth: tokens.border.default,
    borderLeftColor: tokens.color.ink,
    borderStyle: 'dashed',
  },
  matrizApagada: { borderLeftColor: tokens.color.line },
  // Muescas del billete: dos medios círculos de papel sobre la línea de corte.
  muesca: {
    position: 'absolute',
    left: -tokens.spacing.s,
    width: tokens.spacing.l,
    height: tokens.spacing.l,
    borderRadius: tokens.radius.pill,
    backgroundColor: tokens.color.paper,
    borderWidth: tokens.border.default,
    borderColor: tokens.color.ink,
  },
  muescaApagada: { borderColor: tokens.color.line },
  muescaArriba: { top: -tokens.spacing.s - tokens.border.default },
  muescaAbajo: { bottom: -tokens.spacing.s - tokens.border.default },
  mini: {
    flexGrow: 1,
    flexBasis: '40%',
    gap: tokens.spacing.xs,
    padding: tokens.spacing.m,
    borderRadius: tokens.radius.option,
    borderWidth: tokens.border.default,
    borderColor: tokens.color.line,
    backgroundColor: tokens.color.paperCard,
  },
  miniCab: { flexDirection: 'row', alignItems: 'center', gap: tokens.spacing.s },
  elegido: { borderWidth: tokens.border.selected, borderColor: tokens.color.ink },
  radio: {
    width: tokens.size.levelBubble,
    height: tokens.size.levelBubble,
    borderRadius: tokens.radius.pill,
    borderWidth: tokens.border.selected,
    borderColor: tokens.color.ink,
  },
  radioOn: { borderWidth: tokens.size.levelBubble / 3 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: tokens.spacing.s, flexWrap: 'wrap' },
  porMes: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: tokens.spacing.xs,
    flexWrap: 'wrap',
  },
  etiqueta: {
    alignSelf: 'flex-start',
    backgroundColor: tokens.color.ink,
    borderRadius: tokens.radius.pill,
    paddingHorizontal: tokens.spacing.s,
    paddingVertical: tokens.spacing.xs / 2,
  },
});
