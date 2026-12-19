import { addDays, type Breakdown, HOY_PREGUNTAS, mondayOf, type Tally } from '@aptiq/engine';
import { tokens } from '@aptiq/tokens';
import {
  AchievementIcon,
  type AptitudeId,
  AptitudeTile,
  Burst,
  Button,
  CountUp,
  type DiaRacha,
  entrada,
  GlassCard,
  Icon,
  InvitarVentana,
  Logo,
  PaperBackground,
  RachaVentana,
  ProgressRing,
  RewardToast,
  StreakChip,
  PressScale,
  Text,
  WeekStrip,
  withAlpha,
} from '@aptiq/ui';
import * as Haptics from 'expo-haptics';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useReducedMotion, ZoomIn } from 'react-native-reanimated';

import { perfil } from '@/content/content';
import { useAuth } from '@/auth/provider';
import { useStore } from '@/data/provider';
import { AJUSTE_OFRECIDA, faltaInvitar } from '@/invitaciones/invitaciones';
import { useMiCodigo } from '@/screens/invitaciones';
import { APTITUDE_LABELS, aReforzar, historyBreakdown } from '@/practice/run';
import { BotonAnuncio } from '@/anuncios/boton-anuncio';
import { AJUSTE_SESION_EXTRA, loadProgress, permiso, type Progress } from '@/progress/data';
import { tiposDe } from '@/purchases/muro';
import { avisoFinPrueba } from '@/purchases/ofertas-premium';
import { usePlan } from '@/purchases/provider';
import type { Hito } from '@/progress/hitos';
import { comprobarLogros } from '@/progress/logros';
import { programarFinPrueba } from '@/notifications/expo-api';
import { InfoFormato } from '@/screens/info-formato';
import { nivelTexto } from '@/screens/level-chart';
import { Loading } from '@/screens/loading';
import { TabSpacer } from '@/screens/tab-spacer';
import { sonar } from '@/sound/sound';
import { pedirResenaTrasLogro } from '@/share/resena';

/** Día en que ya se enseñó la ventana de la racha: sale una vez al día, tras la primera práctica. */
export const AJUSTE_RACHA_VISTA = 'racha_vista';

/** Día en que ya se celebró el objetivo de hoy: la recompensa sale una vez al día. */
export const AJUSTE_CELEBRADO = 'objetivo_celebrado';

/** «81 %», o null si aún no hay respuestas de esa aptitud (no se inventa un dato). */
const acierto = (t?: Tally) =>
  t && t.total ? `${Math.round((t.correct / t.total) * 100)} %` : null;

const MESES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];
const DIAS = [
  ['L', 'lunes'],
  ['M', 'martes'],
  ['X', 'miércoles'],
  ['J', 'jueves'],
  ['V', 'viernes'],
  ['S', 'sábado'],
  ['D', 'domingo'],
] as const;
/** «2026-11-23» → «23 de noviembre». */
const diaYMes = (dia: string) =>
  `${Number(dia.slice(8, 10))} de ${MESES[Number(dia.slice(5, 7)) - 1]}`;
const alMuro = () => router.push('/muro-pago');
const dias = (n: number) => `${n} ${n === 1 ? 'día' : 'días'}`;

const pares = <T,>(xs: T[]) =>
  Array.from({ length: Math.ceil(xs.length / 2) }, (_, i) => xs.slice(i * 2, i * 2 + 2));

/** Semana de lunes a domingo con los días practicados y el de hoy marcados. */
export function semanaDe(hoy: string, practicados: readonly string[]) {
  const lunes = mondayOf(hoy);
  const hechos = new Set(practicados);
  return DIAS.map(([letra, nombre], i) => {
    const dia = addDays(lunes, i);
    return { dia, letra, nombre, hecho: hechos.has(dia), hoy: dia === hoy };
  });
}

/**
 * Semana de la ventana de la racha: días de la racha actual, días practicados de una racha
 * anterior, días sin practicar desde que empezaste (la racha se rompió ahí) y días aún vacíos.
 */
export function semanaRacha(
  hoy: string,
  practicados: readonly string[],
  racha: number,
): DiaRacha[] {
  const desde = addDays(hoy, -(racha - 1));
  const primero = [...practicados].sort()[0] ?? hoy;
  return semanaDe(hoy, practicados).map(({ dia, letra, nombre, hecho, hoy: esHoy }) => ({
    letra,
    nombre,
    hoy: esHoy,
    estado: hecho
      ? dia >= desde && racha > 0
        ? 'racha'
        : 'antes'
      : dia < hoy && dia >= primero
        ? 'fallo'
        : 'vacio',
  }));
}

const DIAS_CORTOS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
/** «2026-12-20» → «Dom 20 dic», para el talón de la racha. */
export const fechaTalon = (dia: string) =>
  `${DIAS_CORTOS[semanaDe(dia, []).findIndex((d) => d.hoy)]} ${Number(dia.slice(8, 10))} ${MESES[Number(dia.slice(5, 7)) - 1]!.slice(0, 3)}`;

export { haciaSiguiente } from '@/screens/tarjeta-nivel';

/**
 * Inicio v2 (prototipo `inicio-v2.html`, aprobado el 2026-11-25): objetivo de hoy con anillo y
 * semana, racha, nivel con barra al siguiente, simulacro y aptitudes en casillas. Al cumplir el
 * objetivo, una recompensa: anillo, burbujas, sonido, vibración y aviso (ENT-01, ENT-02, SIM-01).
 */
export function Inicio() {
  const store = useStore();
  const [abierto, setAbierto] = useState(false);
  const [historial, setHistorial] = useState<Breakdown | null>(null);
  const [progreso, setProgreso] = useState<Progress | null>(null);
  const [hayTest, setHayTest] = useState(false);
  const [fecha, setFecha] = useState<string | null>(null);
  const [celebra, setCelebra] = useState(0);
  const [aviso, setAviso] = useState(false);
  // Objetivo celebrándose: el aviso de logro espera a que termine.
  const [objetivoEnCurso, setObjetivoEnCurso] = useState(false);
  const [logros, setLogros] = useState<Hito[]>([]);
  const [avisoLogro, setAvisoLogro] = useState(false);
  // Burbujas: salen cuando el anillo termina de llenarse, no al empezar.
  const [estallido, setEstallido] = useState(0);
  // Ventana de la racha (una vez al día) y encendido de la llama de la cabecera al cerrarla.
  const [verRacha, setVerRacha] = useState(false);
  const [encenderChip, setEncenderChip] = useState(0);
  // Ventana para invitar (una sola vez) y tu código.
  const { auth, session } = useAuth();
  const conCuenta = !!auth && !!session;
  const [verInvitar, setVerInvitar] = useState(false);
  const mio = useMiCodigo(verInvitar);
  // Se apunta al cerrarla, no al abrirla: si la pantalla se monta y desmonta al arrancar, no se pierde.
  const cerrarInvitar = useCallback(() => {
    setVerInvitar(false);
    void store.setSetting(AJUSTE_OFRECIDA, '1');
  }, [store]);
  const nivel = progreso?.semanas[progreso.semanas.length - 1] ?? null;
  const { plan } = usePlan();
  const reduce = useReducedMotion();
  // Con el texto del sistema muy grande, las casillas a lo ancho y el botón del simulacro debajo.
  const textoGrande = useWindowDimensions().fontScale >= TEXTO_GRANDE;
  const a = progreso ? permiso(progreso, plan.premium) : null;

  // Al volver a Inicio se relee: una sesión o un simulacro pueden haber cambiado los datos.
  useFocusEffect(
    useCallback(() => {
      Promise.all([
        store.getSetting('niveles'),
        loadProgress(store),
        store.getSetting('fecha'),
        store.getSetting(AJUSTE_CELEBRADO),
        store.getSetting(AJUSTE_RACHA_VISTA),
        store.getSetting(AJUSTE_OFRECIDA),
        faltaInvitar(store),
      ]).then(async ([raw, p, f, celebrado, rachaVista, ofrecida, falta]) => {
        setHayTest(raw !== null);
        setProgreso(p);
        setFecha(f);
        // Prueba de Premium: aviso un día antes de que acabe, con lo conseguido hasta hoy (PAY-05).
        if (plan.prueba) {
          const dias = `${p.racha} ${p.racha === 1 ? 'día' : 'días'}`;
          programarFinPrueba(
            avisoFinPrueba(plan, Date.now()),
            `Llevas ${p.totalRespondidas} preguntas respondidas y una racha de ${dias}.`,
          ).catch(() => {});
        }
        // Primera práctica de hoy: ventana de la racha (una vez al día; antes que el objetivo).
        const racha = p.racha > 0 && p.diasPractica.includes(p.hoy) && rachaVista !== p.hoy;
        if (racha) {
          await store.setSetting(AJUSTE_RACHA_VISTA, p.hoy);
          setVerRacha(true);
        }
        // Objetivo cumplido hoy y aún sin celebrar: recompensa (una vez al día).
        const objetivo = p.hoyRespondidas >= HOY_PREGUNTAS && celebrado !== p.hoy;
        if (objetivo) {
          await store.setSetting(AJUSTE_CELEBRADO, p.hoy);
          setObjetivoEnCurso(true);
          setCelebra((n) => n + 1);
        }
        // Sin haber invitado a nadie y con cuenta para compartir: ventana para invitar, una sola
        // vez y en un momento sin otra celebración (si coincide, sale la vez siguiente).
        if (conCuenta && ofrecida !== '1' && falta && !racha && !objetivo) {
          setVerInvitar(true);
        }
      });
      store.attempts().then((list) => setAbierto(list.some((x) => x.finishedAt === null)));
      historyBreakdown(store).then(setHistorial);
      // Logros nuevos (p. ej. tras una práctica o un simulacro): se celebran aquí (2026-12-17).
      comprobarLogros(store).then((n) => n.length && setLogros(n));
    }, [store, plan, conCuenta]),
  );

  // Al abrirse la ventana de la racha: sonido y vibración.
  useEffect(() => {
    if (!verRacha) return;
    void sonar(store, 'objetivo');
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  }, [verRacha, store]);
  const cerrarRacha = useCallback(() => {
    setVerRacha(false);
    setEncenderChip((n) => n + 1);
  }, []);

  // La recompensa llega cuando el anillo termina de llenarse (y después de la ventana de la racha).
  useEffect(() => {
    if (!celebra || verRacha) return;
    const t = setTimeout(
      () => {
        void sonar(store, 'objetivo');
        setEstallido((n) => n + 1);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        setAviso(true);
      },
      reduce ? 0 : tokens.motion.countUp,
    );
    return () => clearTimeout(t);
  }, [celebra, verRacha, reduce, store]);

  // Logro nuevo: aviso con su icono, sonido y vibración, después del objetivo si coinciden.
  useEffect(() => {
    if (!logros.length || objetivoEnCurso || verRacha || verInvitar) return;
    const t = setTimeout(
      () => {
        void sonar(store, 'objetivo');
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        setAvisoLogro(true);
      },
      reduce ? 0 : tokens.motion.spring,
    );
    return () => clearTimeout(t);
  }, [logros, objetivoEnCurso, verRacha, verInvitar, reduce, store]);

  const hechas = Math.min(progreso?.hoyRespondidas ?? 0, HOY_PREGUNTAS);
  const cumplido = hechas >= HOY_PREGUNTAS;
  const semana = progreso ? semanaDe(progreso.hoy, progreso.diasPractica) : null;
  const hoyIdx = semana?.findIndex((d) => d.hoy) ?? -1;
  const reforzar = historial ? aReforzar(historial) : null;

  const detalleHoy = !progreso
    ? ' '
    : progreso.hoyHecha
      ? plan.premium
        ? 'Hecha · puedes repetirla'
        : 'Mañana, otra'
      : cumplido
        ? 'Mañana, otra'
        : hechas > 0
          ? `Te quedan ${HOY_PREGUNTAS - hechas} ${HOY_PREGUNTAS - hechas === 1 ? 'pregunta' : 'preguntas'} para el objetivo`
          : plan.premium && progreso.due.length
            ? `${HOY_PREGUNTAS} preguntas · ${progreso.due.length} ${progreso.due.length === 1 ? 'tipo' : 'tipos'} de repaso`
            : `${HOY_PREGUNTAS} preguntas · empieza por lo más flojo`;
  const sesionBloqueada = a !== null && !a.sesionHoy;
  const agotado = a !== null && !a.simulacro && !abierto;
  // Al irse el aviso del objetivo cumplido, se pide la reseña si toca (CRE-02).
  const ocultarAviso = useCallback(() => {
    setAviso(false);
    setObjetivoEnCurso(false);
    void pedirResenaTrasLogro(store);
  }, [store]);
  const ocultarLogro = useCallback(() => {
    setAvisoLogro(false);
    setLogros([]);
    void pedirResenaTrasLogro(store);
  }, [store]);

  // Hasta leer el progreso, esqueletos: nada de «0 de 12» ni «Haz el test» que luego cambian.
  if (!progreso) return <Loading text="Cargando inicio" />;

  return (
    <View style={styles.flex}>
      <PaperBackground scroll style={styles.content}>
        <Animated.View
          entering={entrada(0, reduce)}
          style={styles.cabecera}
          accessibilityRole="header"
          accessibilityLabel="Inicio"
        >
          <Logo />
          <View style={styles.cabeceraDerecha}>
            {progreso && progreso.racha > 0 && (
              <StreakChip
                dias={progreso.racha}
                hoy={progreso.diasPractica.includes(progreso.hoy)}
                enciende={encenderChip}
              />
            )}
            <NivelChip nivel={hayTest && nivel ? nivel.global : null} />
            <InfoFormato />
          </View>
        </Animated.View>

        <Animated.View entering={entrada(1, reduce)}>
          <Text variant="label" color="graphite">
            Guardia Civil
            {progreso?.diasExamen != null && fecha
              ? ` · examen en ${MESES[Number(fecha.slice(5, 7)) - 1]} de ${fecha.slice(0, 4)}`
              : ''}
          </Text>
        </Animated.View>

        <Animated.View entering={entrada(2, reduce)}>
          {/* Sin agrupar: dentro hay un botón al que debe llegar el lector de pantalla. */}
          <GlassCard accessible={false} style={styles.tarjeta}>
            <View style={styles.hoy}>
              <View>
                <ProgressRing
                  value={hechas / HOY_PREGUNTAS}
                  label={`Objetivo de hoy: ${hechas} de ${HOY_PREGUNTAS} preguntas`}
                >
                  {cumplido ? (
                    // Cumplido: la cifra se convierte en un tick (sobraba «12 de 12»).
                    <Animated.View entering={ZoomIn.springify().delay(tokens.motion.countUp)}>
                      <Icon name="check" size={tokens.size.icon * 2} strokeWidth={3} />
                    </Animated.View>
                  ) : (
                    <>
                      <CountUp
                        value={hechas}
                        format={(n) => String(Math.round(n))}
                        variant="questionTitle"
                      />
                      <Text variant="label" color="graphiteStrong">
                        de {HOY_PREGUNTAS}
                      </Text>
                    </>
                  )}
                </ProgressRing>
                <Burst disparo={estallido} />
              </View>
              <View style={styles.flex}>
                <Text variant="questionTitle">Sesión de hoy</Text>
                <Text variant="caption" color="graphiteStrong">
                  {detalleHoy}
                </Text>
              </View>
            </View>
            {sesionBloqueada ? (
              // Iconos propios y una palabra (prototipo `inicio-sesion-hoy.html`, opción A).
              <View style={styles.acciones}>
                <View style={styles.flex}>
                  <Button
                    label="Premium"
                    icon="ilimitado"
                    variant="ink"
                    accessibilityLabel="Otra sesión, sin límites, con Premium"
                    onPress={alMuro}
                  />
                </View>
                <BotonAnuncio
                  label="Anuncio"
                  icon="anuncio"
                  variant="secondary"
                  accessibilityLabel="Otra sesión viendo un anuncio"
                  onPremio={async () => {
                    await store.setSetting(AJUSTE_SESION_EXTRA, progreso.hoy);
                    router.push('/practica');
                  }}
                />
              </View>
            ) : (
              <Button
                label={progreso.hoyHecha ? 'Otra sesión' : 'Empezar sesión de hoy'}
                onPress={() => router.push('/practica')}
                // Con el objetivo cumplido, el amarillo es el anillo: el botón pasa a secundario.
                variant={cumplido || progreso.hoyHecha ? 'secondary' : 'primary'}
              />
            )}
            {semana && <WeekStrip dias={semana} marcar={celebra ? hoyIdx : null} />}
          </GlassCard>
        </Animated.View>

        {/* En tinta solo con el simulacro gratuito agotado: ahí la acción es Premium. */}
        <Animated.View
          entering={entrada(4, reduce)}
          style={[styles.carta, styles.simulacro, agotado && styles.tinta]}
        >
          <Text variant="label" color="graphite" style={agotado && styles.enTinta}>
            {abierto ? 'Simulacro oficial · a medias' : 'Simulacro oficial'}
          </Text>
          <View style={[styles.datos, textoGrande && styles.datosColumna]}>
            {agotado ? (
              <View style={styles.flex}>
                <Text variant="caption" style={styles.enTinta}>
                  Próximo gratuito el lunes
                </Text>
                <Text variant="bodyStrong" color="paper">
                  {diaYMes(a.proximoSimulacro!)}
                </Text>
              </View>
            ) : (
              <View
                style={[styles.cifras, styles.datos]}
                accessible
                accessibilityLabel={cifrasSimulacro()
                  .map(([n, unidad]) =>
                    n === null ? `${unidad}: pendiente de confirmar` : `${n} ${unidad}`,
                  )
                  .join(', ')}
              >
                {cifrasSimulacro().map(([n, unidad]) => (
                  <View key={unidad}>
                    {n === null ? (
                      <Text variant="caption" color="graphiteStrong">
                        Pendiente de confirmar
                      </Text>
                    ) : (
                      <Text variant="screenTitle">{n}</Text>
                    )}
                    <Text variant="label" color="graphite">
                      {unidad}
                    </Text>
                  </View>
                ))}
              </View>
            )}
            {agotado ? (
              <Button label="Ver Premium" onPress={alMuro} variant="onInk" />
            ) : (
              <Button
                label={abierto ? 'Continuar' : 'Empezar'}
                onPress={() => router.push('/simulacro')}
                variant="secondary"
              />
            )}
          </View>
        </Animated.View>

        <Animated.View entering={entrada(5, reduce)} style={styles.bloque}>
          <Text variant="label" color="graphite" accessibilityRole="header">
            Practica por aptitud
          </Text>
          {/* De dos en dos: la última casilla, si va sola, no se estira a todo el ancho. */}
          {(textoGrande
            ? Object.entries(APTITUDE_LABELS).map((e) => [e])
            : pares(Object.entries(APTITUDE_LABELS))
          ).map((fila) => (
            <View key={fila[0]![0]} style={styles.rejilla}>
              {fila.map(([id, label]) => {
                const bloqueada = a !== null && tiposDe(id, a.tipos).length === 0;
                const n = nivel?.porAptitud[id];
                const t = historial?.byAptitude[id];
                return (
                  <View key={id} style={styles.flex}>
                    <AptitudeTile
                      aptitud={id as AptitudeId}
                      label={label}
                      acierto={acierto(t)}
                      fraccion={t && t.total ? t.correct / t.total : null}
                      nivel={plan.premium && n !== undefined ? Math.round(n) : null}
                      weak={reforzar === id}
                      locked={bloqueada}
                      onPress={() =>
                        bloqueada
                          ? alMuro()
                          : router.push({ pathname: '/practica', params: { aptitud: id } })
                      }
                    />
                  </View>
                );
              })}
              {fila.length === 1 && !textoGrande && <View style={styles.flex} />}
            </View>
          ))}
        </Animated.View>
        <TabSpacer />
      </PaperBackground>
      <InvitarVentana
        visible={verInvitar}
        codigo={mio.codigo}
        error={mio.error}
        onCompartir={() => {
          mio.compartir();
          cerrarInvitar();
        }}
        onClose={cerrarInvitar}
      />
      <RachaVentana
        visible={verRacha}
        dias={progreso.racha}
        semana={semanaRacha(progreso.hoy, progreso.diasPractica, progreso.racha)}
        fecha={fechaTalon(progreso.hoy)}
        onClose={cerrarRacha}
      />
      <RewardToast
        visible={aviso}
        titulo="Objetivo de hoy cumplido"
        detalle={progreso && progreso.racha > 0 ? `Racha de ${dias(progreso.racha)}` : undefined}
        onHide={ocultarAviso}
      />
      <RewardToast
        visible={avisoLogro}
        titulo={logros.length > 1 ? `${logros.length} logros conseguidos` : 'Logro conseguido'}
        detalle={logros.map((h) => h.titulo).join(' · ')}
        icono={
          logros[0] && (
            <AchievementIcon
              id={logros[0].id}
              dimension={tokens.size.icon + tokens.spacing.s}
              trazo={tokens.color.paper}
              marca={tokens.color.highlighter}
            />
          )
        }
        onPress={() => router.navigate('/cuenta')}
        pista="Abre Cuenta"
        onHide={ocultarLogro}
      />
    </View>
  );
}

/** Nivel global en la cabecera, como la racha; lleva a Cuenta, donde está la tarjeta completa. */
function NivelChip({ nivel }: { nivel: number | null }) {
  return (
    <PressScale
      onPress={() => router.navigate('/cuenta')}
      accessibilityRole="button"
      accessibilityLabel={
        nivel !== null
          ? `Nivel ${nivelTexto(nivel)} de 5. Ver en Cuenta`
          : 'Nivel sin calcular. Ver en Cuenta'
      }
      // Se dibuja a 40 como la racha; el área táctil llega a 44.
      hitSlop={{ top: tokens.spacing.xs / 2, bottom: tokens.spacing.xs / 2 }}
      style={styles.nivelChip}
    >
      <Text variant="label" color="graphiteStrong">
        Nivel
      </Text>
      <Text variant="timer">{nivel !== null ? nivelTexto(nivel) : '—'}</Text>
    </PressScale>
  );
}

const TEXTO_GRANDE = 1.25;

/** Preguntas y minutos del simulacro oficial, leídos del perfil (null = pendiente de confirmar). */
function cifrasSimulacro(): [number | null, string][] {
  const f = perfil().format;
  return [
    [f.preguntas, 'preguntas'],
    [f.minutos, 'minutos'],
  ];
}

const styles = StyleSheet.create({
  acciones: { flexDirection: 'row', alignItems: 'flex-start', gap: tokens.spacing.s },
  flex: { flex: 1 },
  content: { gap: tokens.spacing.l },
  cabecera: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: tokens.size.touchMin,
  },
  cabeceraDerecha: { flexDirection: 'row', alignItems: 'center', gap: tokens.spacing.xs },
  tarjeta: { gap: tokens.spacing.l },
  hoy: { flexDirection: 'row', alignItems: 'center', gap: tokens.spacing.l },
  carta: {
    gap: tokens.spacing.m,
    padding: tokens.spacing.xl,
    backgroundColor: tokens.color.paperCard,
    borderRadius: tokens.radius.card,
    borderWidth: tokens.border.hairline,
    borderColor: tokens.color.line,
  },
  // Mismo contorno que la racha (StreakChip).
  nivelChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.spacing.s,
    minHeight: tokens.size.touchMin - tokens.spacing.xs,
    paddingHorizontal: tokens.spacing.m,
    borderRadius: tokens.radius.pill,
    borderWidth: tokens.border.default,
    borderColor: tokens.color.ink,
  },
  simulacro: { gap: tokens.spacing.l },
  tinta: { backgroundColor: tokens.color.ink, borderColor: tokens.color.ink },
  enTinta: { color: withAlpha(tokens.color.paper, tokens.opacity.onInkSecondary) },
  cifras: { flexGrow: 1, flexWrap: 'wrap' },
  datos: { flexDirection: 'row', alignItems: 'flex-end', gap: tokens.spacing.xxl },
  // Con el texto grande del sistema, el botón baja debajo de las cifras.
  datosColumna: { flexDirection: 'column', alignItems: 'stretch' },
  bloque: { gap: tokens.spacing.m, marginTop: tokens.spacing.s },
  rejilla: { flexDirection: 'row', gap: tokens.spacing.s },
});
