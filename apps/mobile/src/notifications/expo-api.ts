import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import { HOY_PREGUNTAS } from '@aptiq/engine';

import type { ReminderApi } from './reminder';

const CANAL = 'recordatorio';
/** Aviso de fin de la prueba de Premium (PAY-05): fuera de los recordatorios, que se cancelan en bloque. */
const FIN_PRUEBA = 'fin-prueba';

/** Notificaciones locales con `expo-notifications` (NOT-01). Sin servidor ni cuenta. */
// El canal se crea también al programar: el ajuste se sincroniza y otro móvil puede programar sin haber pedido permiso aquí.
async function canal() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CANAL, {
      name: 'Recordatorio diario',
      importance: AndroidImportance.DEFAULT,
    });
  }
}

export const expoReminderApi: ReminderApi = {
  async pedirPermiso() {
    await canal();
    const actual = await Notifications.getPermissionsAsync();
    if (actual.granted) return true;
    return (await Notifications.requestPermissionsAsync()).granted;
  },
  // Cancela los recordatorios, pero no el aviso de fin de prueba.
  async cancelarTodo() {
    const programadas = await Notifications.getAllScheduledNotificationsAsync();
    await Promise.all(
      programadas
        .filter((n) => n.identifier !== FIN_PRUEBA)
        .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
    );
  },
  async programar(fecha) {
    await canal();
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Sesión de hoy',
        body: `Tienes ${HOY_PREGUNTAS} preguntas preparadas para hoy.`,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: fecha,
        channelId: CANAL,
      },
    });
  },
};

/**
 * Aviso un día antes de que acabe la prueba de Premium (PAY-05), con lo conseguido. Solo si ya hay
 * permiso de notificaciones (no se pide por esto); se reprograma con datos frescos al abrir Inicio.
 */
export async function programarFinPrueba(fecha: number | null, cuerpo: string) {
  await Notifications.cancelScheduledNotificationAsync(FIN_PRUEBA).catch(() => {});
  if (fecha === null || !(await Notifications.getPermissionsAsync()).granted) return;
  await canal();
  await Notifications.scheduleNotificationAsync({
    identifier: FIN_PRUEBA,
    content: { title: 'Tu prueba de Premium acaba mañana', body: cuerpo },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: fecha,
      channelId: CANAL,
    },
  });
}
