import { fireEvent, render, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { createMemoryStore } from '@/data/memory-store';
import type { PurchasesApi } from '@/purchases/api';
import { createLocalPurchases } from '@/purchases/local';
import { tiposDe } from '@/purchases/muro';

import { MuroPago } from './muro-pago';

// Fase 7 · T4 (PAY-01, PAY-02, PAY-03).

const mockRouter = { back: jest.fn(), replace: jest.fn(), canGoBack: () => true };
jest.mock('expo-router', () => ({
  get router() {
    return mockRouter;
  },
  useLocalSearchParams: () => mockParams,
}));
let mockParams: { plan?: string } = {};
let mockApi: PurchasesApi = createLocalPurchases();
jest.mock('@/purchases/provider', () => ({ usePlan: () => ({ api: mockApi }) }));
const mockStore = createMemoryStore();
jest.mock('@/data/provider', () => ({ useStore: () => mockStore }));

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const pintar = () =>
  render(
    <SafeAreaProvider initialMetrics={metrics}>
      <MuroPago />
    </SafeAreaProvider>,
  );

beforeEach(() => {
  mockRouter.back.mockClear();
  mockApi = createLocalPurchases();
});

test('muestra los tres planes con el pase de 6 meses elegido y sin prueba gratuita', async () => {
  await pintar();
  expect(
    await screen.findByRole('radio', {
      name: 'Pase 6 meses, Pago único · 3,33 € al mes, 19,99 €',
      checked: true,
    }),
  ).toBeOnTheScreen();
  expect(screen.getAllByRole('radio')).toHaveLength(3);
  expect(
    screen.getByRole('radio', { name: 'Pase 12 meses, Pago único · 2,50 € al mes, 29,99 €' }),
  ).toBeOnTheScreen();
  expect(
    screen.getByRole('radio', { name: 'Mensual, Se cancela cuando quieras, 4,99 €' }),
  ).toBeOnTheScreen();
  expect(screen.queryByText(/días gratis/)).toBeNull();
  // Opción A: el botón lleva el precio del plan elegido; las ventajas, en iconos.
  expect(screen.getByRole('button', { name: 'Continuar · 19,99 €' })).toBeOnTheScreen();
  expect(screen.getByText('Niveles 3 a 5')).toBeOnTheScreen();
});

test('el mensual explica que se renueva', async () => {
  await pintar();
  await fireEvent.press(await screen.findByRole('radio', { name: /^Mensual/ }));
  expect(screen.getByText(/4,99 € al mes. Se renueva/)).toBeOnTheScreen();
});

test('al elegir un pase el texto dice que no se renueva, y al comprarlo se cierra', async () => {
  await pintar();
  await fireEvent.press(await screen.findByRole('radio', { name: /^Pase 12 meses/ }));
  expect(screen.getByText(/No se renueva/)).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: /^Continuar/ }));
  expect(mockRouter.back).toHaveBeenCalled();
});

test('sin red explica qué pasa y no cierra', async () => {
  mockApi = {
    ...createLocalPurchases(),
    comprar: async () => ({
      resultado: 'sin-red',
      plan: { premium: false, hasta: null, renueva: false, gestionUrl: null },
    }),
  };
  await pintar();
  await fireEvent.press(await screen.findByRole('button', { name: /^Continuar/ }));
  expect(await screen.findByText(/No hay conexión/)).toBeOnTheScreen();
  expect(mockRouter.back).not.toHaveBeenCalled();
});

test('restaurar sin compras lo dice; la X cierra sin comprar', async () => {
  await pintar();
  await fireEvent.press(await screen.findByRole('button', { name: 'Restaurar compras' }));
  expect(await screen.findByText(/No hay compras que restaurar/)).toBeOnTheScreen();
  await fireEvent.press(
    screen.getByRole('button', { name: 'Cerrar, seguir con el plan gratuito' }),
  );
  expect(mockRouter.back).toHaveBeenCalled();
});

test('tiposDe: abstracta no tiene tipos gratis; numérica solo series', () => {
  const gratis = ['NUM.SERIE', 'DAT.COMPARA', 'VER.ORDEN'] as const;
  expect(tiposDe('abstracta', gratis)).toEqual([]);
  expect(tiposDe('numerica', gratis)).toEqual(['NUM.SERIE']);
});

test('al pie enlaza Términos de uso y Privacidad de la web (Apple, norma 3.1.2)', async () => {
  process.env.EXPO_PUBLIC_WEB_URL = 'https://web.prueba/';
  const abrir = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  await pintar();
  await fireEvent.press(await screen.findByRole('link', { name: 'Términos de uso' }));
  await fireEvent.press(screen.getByRole('link', { name: 'Privacidad' }));
  expect(abrir.mock.calls.map((c) => c[0])).toEqual([
    'https://web.prueba/terminos.html',
    'https://web.prueba/privacidad.html',
  ]);
  delete process.env.EXPO_PUBLIC_WEB_URL;
});

test('desde la oferta de Inicio llega elegido el pase recomendado (PAY-04)', async () => {
  mockParams = { plan: 'doce-meses' };
  await pintar();
  expect(
    await screen.findByRole('radio', {
      name: 'Pase 12 meses, Pago único · 2,50 € al mes, 29,99 €',
      checked: true,
    }),
  ).toBeOnTheScreen();
  mockParams = {};
});
