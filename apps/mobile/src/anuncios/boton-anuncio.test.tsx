import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { createMemoryStore } from '@/data/memory-store';

import { apuntarRecompensa, estadoAnuncio, recompensas } from './anuncios';
import { BotonAnuncio } from './boton-anuncio';

// Fase 10 · F4 (ADS-01): anuncio voluntario, solo gratis, uno por hora y 3 al día.

jest.mock('expo-router', () => ({
  useFocusEffect: (cb: () => void | (() => void)) =>
    jest.requireActual('react').useEffect(cb, [cb]),
}));
let mockStore = createMemoryStore();
jest.mock('@/data/provider', () => ({ useStore: () => mockStore }));
let mockPremium = false;
jest.mock('@/purchases/provider', () => ({ usePlan: () => ({ plan: { premium: mockPremium } }) }));
const mockVer = jest.fn();
jest.mock('./anuncios', () => ({
  ...jest.requireActual('./anuncios'),
  hayAnuncios: () => true,
  verAnuncio: (seguir: () => boolean) => mockVer(seguir),
}));

beforeEach(() => {
  mockStore = createMemoryStore();
  mockPremium = false;
  mockVer.mockReset();
});

test('con el anuncio visto da la recompensa, la apunta y el botón se va', async () => {
  mockVer.mockResolvedValue('premio');
  const onPremio = jest.fn();
  await render(<BotonAnuncio label="Otra sesión con un anuncio" onPremio={onPremio} />);
  await fireEvent.press(await screen.findByText('Otra sesión con un anuncio'));
  await waitFor(() => expect(onPremio).toHaveBeenCalledTimes(1));
  expect(await recompensas(mockStore)).toHaveLength(1);
  expect(screen.queryByText('Otra sesión con un anuncio')).toBeNull();
});

test('sin anuncio disponible lo dice y no se pierde nada', async () => {
  mockVer.mockResolvedValue('sin-anuncio');
  const onPremio = jest.fn();
  await render(<BotonAnuncio label="Ver con un anuncio" onPremio={onPremio} />);
  await fireEvent.press(await screen.findByText('Ver con un anuncio'));
  expect(await screen.findByText('Ahora no hay anuncios. Prueba más tarde.')).toBeTruthy();
  expect(onPremio).not.toHaveBeenCalled();
  expect(await recompensas(mockStore)).toHaveLength(0);
});

test('no hay anuncio con Premium ni antes de una hora desde el último', async () => {
  const ahora = Date.now();
  expect((await estadoAnuncio(mockStore, true, ahora)).disponible).toBe(false);
  await apuntarRecompensa(mockStore, ahora - 60_000);
  expect((await estadoAnuncio(mockStore, false, ahora)).disponible).toBe(false);
  expect((await estadoAnuncio(mockStore, false, ahora + 3_600_000)).disponible).toBe(true);
});

test('una recompensa guardada rota no se salta el límite de una hora', async () => {
  const ahora = Date.now();
  await apuntarRecompensa(mockStore, ahora - 60_000);
  const guardadas = JSON.parse((await mockStore.getSetting('anuncios')) ?? '[]') as unknown[];
  await mockStore.setSetting('anuncios', JSON.stringify([...guardadas, { dia: 'x' }, null]));
  expect(await recompensas(mockStore)).toHaveLength(1);
  expect((await estadoAnuncio(mockStore, false, ahora)).disponible).toBe(false);
});

test('el anuncio no se enseña si la pantalla ya no está delante', async () => {
  let seguir: () => boolean = () => true;
  mockVer.mockImplementation(async (s: () => boolean) => {
    seguir = s;
    return 'sin-anuncio';
  });
  const { unmount } = await render(
    <BotonAnuncio label="Ver con un anuncio" onPremio={jest.fn()} />,
  );
  await fireEvent.press(await screen.findByText('Ver con un anuncio'));
  expect(seguir()).toBe(true);
  await unmount();
  expect(seguir()).toBe(false);
});
