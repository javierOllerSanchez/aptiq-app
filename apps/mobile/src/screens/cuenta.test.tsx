import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { createMemoryStore } from '@/data/memory-store';

import { Ajustes, Cuenta } from './cuenta';
import { Invitar } from './invitaciones';
import { Historial } from './historial';

// Fase 5 · T5 (ONB-03, PRO-02). Router y sesión simulados.

const mockPush = jest.fn();
const mockNavigate = jest.fn();
const mockReplace = jest.fn();
jest.mock('expo-router', () => ({
  router: {
    push: (...a: unknown[]) => mockPush(...a),
    navigate: (...a: unknown[]) => mockNavigate(...a),
    replace: (...a: unknown[]) => mockReplace(...a),
  },
  useFocusEffect: (cb: () => void | (() => void)) =>
    jest.requireActual('react').useEffect(cb, [cb]),
}));

let mockAuth: Record<string, unknown> = {};
jest.mock('@/auth/provider', () => ({ useAuth: () => mockAuth }));

let mockStore = createMemoryStore();
jest.mock('@/data/provider', () => ({ useStore: () => mockStore }));
let mockPremium = true;
jest.mock('@/purchases/provider', () => ({
  usePlan: () => ({
    plan: { premium: mockPremium },
    api: jest.requireActual('@/purchases/local').createLocalPurchases(),
  }),
}));

const mockVerAnuncio = jest.fn(async () => 'sin-anuncio');
jest.mock('@/anuncios/anuncios', () => ({
  ...jest.requireActual('@/anuncios/anuncios'),
  hayAnuncios: () => true,
  verAnuncio: () => mockVerAnuncio(),
}));

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const wrap = (ui: React.ReactElement) =>
  render(<SafeAreaProvider initialMetrics={metrics}>{ui}</SafeAreaProvider>);

const q = { type: 'NUM.SERIE' as const, level: 2 as const, seed: 'x', answer: 0, marked: false };

beforeEach(() => {
  mockPush.mockClear();
  mockNavigate.mockClear();
  mockStore = createMemoryStore();
  mockPremium = true;
});

test('sin Supabase configurado lo dice y no ofrece crear cuenta', async () => {
  mockAuth = {
    auth: null,
    session: null,
    status: { lastSync: null, pending: 0 },
    syncNow: () => {},
  };
  await wrap(<Cuenta />);
  expect(screen.getByText(/no están disponibles/)).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Enviar código' })).toBeNull();
});

test('invitación: avisa de lo que se subirá, envía el código y pasa a la pantalla del código', async () => {
  await mockStore.saveSession({ id: 's1', creada: 1, questions: [q] });
  const sendCode = jest.fn(async () => ({ ok: true }));
  mockAuth = {
    auth: { sendCode },
    session: null,
    status: { lastSync: null, pending: 0 },
    syncNow: () => {},
  };
  await wrap(<Cuenta />);

  // Cuenta v2: el formulario está en una hoja que se abre desde la fila.
  await fireEvent.press(await screen.findByRole('button', { name: /^Guarda tu progreso/ }));
  expect(await screen.findByText(/0 simulacros y 1 sesión/)).toBeOnTheScreen();
  await fireEvent.changeText(screen.getByLabelText('Correo electrónico'), ' Ana@Correo.es ');
  await fireEvent.press(screen.getByRole('button', { name: 'Enviar código' }));
  await waitFor(() =>
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/codigo',
      params: { email: 'ana@correo.es' },
    }),
  );
});

test('invitación: un error del servidor se explica con texto', async () => {
  const sendCode = jest.fn(async () => ({ ok: false, error: 'demasiados_intentos' }));
  mockAuth = {
    auth: { sendCode },
    session: null,
    status: { lastSync: null, pending: 0 },
    syncNow: () => {},
  };
  await wrap(<Cuenta />);
  // Cuenta v2: el formulario está en una hoja que se abre desde la fila.
  await fireEvent.press(await screen.findByRole('button', { name: /^Guarda tu progreso/ }));
  await fireEvent.changeText(screen.getByLabelText('Correo electrónico'), 'ana@correo.es');
  await fireEvent.press(screen.getByRole('button', { name: 'Enviar código' }));
  expect(await screen.findByText(/varios códigos seguidos/)).toBeOnTheScreen();
  expect(mockPush).not.toHaveBeenCalled();
});

test('con sesión: correo, estado de sincronización y cerrar sesión', async () => {
  const signOut = jest.fn(async () => {});
  const syncNow = jest.fn();
  mockAuth = {
    auth: { signOut },
    session: { user: { email: 'ana@correo.es' } },
    status: { lastSync: null, pending: 2 },
    syncNow,
  };
  await wrap(<Cuenta />);
  // El correo ya no está en la ficha (manda el nombre): vive en Ajustes › Tu cuenta.
  expect(await screen.findByText('Tu perfil')).toBeOnTheScreen();
  expect(screen.queryByText('ana@correo.es')).toBeNull();
  await wrap(<Ajustes />);
  expect(await screen.findByText('ana@correo.es')).toBeOnTheScreen();
  expect(screen.getByText('2 cambios pendientes de subir')).toBeOnTheScreen();
  expect(syncNow).toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: /Cerrar sesión/ }));
  await waitFor(() => expect(signOut).toHaveBeenCalledTimes(1));
});

test('borrar cuenta: pide confirmación y, al confirmar, borra y vuelve al principio', async () => {
  const deleteAccount = jest.fn(async () => ({ ok: true }));
  mockAuth = {
    auth: { deleteAccount },
    session: { user: { email: 'ana@correo.es' } },
    status: { lastSync: 1, pending: 0 },
    syncNow: () => {},
  };
  await wrap(<Ajustes />);
  await fireEvent.press(screen.getByRole('button', { name: /^Borrar cuenta, Elimina/ }));
  expect(deleteAccount).not.toHaveBeenCalled();
  expect(screen.getByText('¿Borrar tu cuenta?')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Borrar cuenta' }));
  await waitFor(() => expect(deleteAccount).toHaveBeenCalledTimes(1));
  expect(mockReplace).toHaveBeenCalledWith('/onboarding');
});

test('Historial vacío lo explica', async () => {
  await wrap(<Historial />);
  expect(await screen.findByText(/cuando termines el primero/)).toBeOnTheScreen();
});

test('Historial lista la práctica y abre su revisión', async () => {
  await mockStore.saveSession({ id: 's1', creada: Date.UTC(2026, 10, 14, 10), questions: [q] });
  await wrap(<Historial />);
  const fila = await screen.findByRole('button', { name: /Práctica · 1 pregunta/ });
  await fireEvent.press(fila);
  expect(mockPush).toHaveBeenCalledWith({ pathname: '/repasar', params: { sesion: 's1' } });
});

test('sin test de nivel, Historial no inventa un nivel', async () => {
  await wrap(<Historial />);
  expect(await screen.findByText(/cuando termines el primero/)).toBeOnTheScreen();
  expect(screen.queryByLabelText(/^Nivel global/)).toBeNull();
});

test('Historial abre con «Tu nivel»: nivel global, gráfico legible y nivel por aptitud', async () => {
  await mockStore.setSetting(
    'niveles',
    JSON.stringify({ 'NUM.CALC': 2, 'NUM.SERIE': 2, 'VER.ORDEN': 2 }),
  );
  await wrap(<Historial />);
  expect(await screen.findByLabelText('Nivel global 2,0 de 5')).toBeOnTheScreen();
  expect(screen.getByLabelText(/^Nivel global en las últimas 4 semanas/)).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: /^Numérica, nivel 2,0 de 5/ })).toBeOnTheScreen();
});

test('plan gratuito: Historial muestra el último simulacro, oculta el resto y el nivel por aptitud (fase 7)', async () => {
  mockPremium = false;
  await mockStore.setSetting('niveles', JSON.stringify({ 'NUM.SERIE': 2, 'VER.ORDEN': 2 }));
  await mockStore.saveSession({ id: 's1', creada: Date.UTC(2026, 10, 14, 10), questions: [q] });
  await wrap(<Historial />);
  expect(await screen.findByLabelText('Nivel global 2,0 de 5')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: /^Numérica, nivel/ })).toBeNull();
  expect(screen.queryByRole('button', { name: /Práctica · 1 pregunta/ })).toBeNull();
  await fireEvent.press(
    screen.getByRole('button', {
      name: /^Historial completo, 1 entrada más.*incluido en Premium$/,
    }),
  );
  expect(mockPush).toHaveBeenCalledWith('/muro-pago');
});

// Fase 10 · ADS-01: con un anuncio, las estadísticas Premium hasta salir de Historial.
test('plan gratuito: un anuncio visto enseña el historial completo y el nivel por aptitud', async () => {
  mockPremium = false;
  mockVerAnuncio.mockResolvedValueOnce('premio');
  await mockStore.setSetting('niveles', JSON.stringify({ 'NUM.SERIE': 2, 'VER.ORDEN': 2 }));
  await mockStore.saveSession({ id: 's1', creada: Date.UTC(2026, 10, 14, 10), questions: [q] });
  await wrap(<Historial />);
  await fireEvent.press(
    await screen.findByRole('button', { name: 'Ver tus estadísticas Premium con un anuncio' }),
  );
  expect(await screen.findByRole('button', { name: /Práctica · 1 pregunta/ })).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: /^Numérica, nivel/ })).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: /^Historial completo/ })).toBeNull();
});

// Fase 10 · CRE-03.
test('con cuenta: muestra el código propio y lo comparte', async () => {
  const share = jest
    .spyOn(jest.requireActual('react-native').Share, 'share')
    .mockResolvedValue({ action: 'sharedAction' });
  mockAuth = {
    auth: {
      codigoInvitacion: async () => ({ ok: true, codigo: 'APTIQ-7KQ2' }),
      exportData: jest.fn(),
    },
    session: { user: { id: 'u1', email: 'ana@correo.es', created_at: '2026-11-01T00:00:00Z' } },
    status: { lastSync: null, pending: 0 },
    syncNow: () => {},
  };
  await wrap(<Invitar />);
  expect(await screen.findByText('APTIQ-7KQ2')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Compartir invitación' }));
  expect(share).toHaveBeenCalledWith({ message: expect.stringContaining('APTIQ-7KQ2') });
  // Compartido: el icono de invitar pierde el punto rojo.
  await waitFor(async () => expect(await mockStore.getSetting('invitacion_compartida')).toBe('1'));
});

test('con cuenta: un código que no existe no se guarda; uno válido queda pendiente', async () => {
  const usarInvitacion = jest
    .fn()
    .mockResolvedValueOnce({ ok: true, estado: 'no_existe' })
    .mockResolvedValueOnce({ ok: true, estado: 'pendiente' });
  mockAuth = {
    auth: {
      usarInvitacion,
      codigoInvitacion: async () => ({ ok: true, codigo: 'APTIQ-AAAA', companeros: 2 }),
    },
    session: { user: { id: 'u1', email: 'ana@correo.es', created_at: '2026-11-01T00:00:00Z' } },
    status: { lastSync: null, pending: 0 },
    syncNow: () => {},
  };
  await wrap(<Invitar />);
  // Guarda cuántos compañeros empezaron con tu código (logros).
  expect(await screen.findByText(/Han empezado con tu código: 2 compañeros/)).toBeOnTheScreen();
  expect(await mockStore.getSetting('invitacion_companeros')).toBe('2');
  await fireEvent.press(await screen.findByRole('button', { name: /^Tengo un código/ }));
  const campo = screen.getByLabelText('Código de invitación');

  await fireEvent.changeText(campo, 'xx');
  await fireEvent.press(screen.getByRole('button', { name: 'Usar código' }));
  expect(await screen.findByText(/tiene la forma APTIQ-7KQ2/)).toBeOnTheScreen();
  expect(usarInvitacion).not.toHaveBeenCalled();

  await fireEvent.changeText(campo, 'zzzz');
  await fireEvent.press(screen.getByRole('button', { name: 'Usar código' }));
  expect(await screen.findByText('Ese código no existe. Revísalo.')).toBeOnTheScreen();
  expect(await mockStore.getSetting('invitacion')).toBeNull();

  await fireEvent.changeText(campo, '7kq2');
  await fireEvent.press(screen.getByRole('button', { name: 'Usar código' }));
  expect(await screen.findByText(/Código APTIQ-7KQ2/)).toBeOnTheScreen();
  expect(screen.getByText(/llega al terminar tu primera Sesión de hoy/)).toBeOnTheScreen();
  expect(usarInvitacion).toHaveBeenLastCalledWith('APTIQ-7KQ2');
});

// Cuenta con iconos arriba (2026-12-18).
test('Cuenta: invitar con aviso mientras no has invitado, y ajustes, arriba a la derecha', async () => {
  mockAuth = {
    auth: { codigoInvitacion: async () => ({ ok: true, codigo: 'APTIQ-7KQ2', companeros: 0 }) },
    session: { user: { id: 'u1', email: 'ana@correo.es', created_at: '2026-11-01T00:00:00Z' } },
    status: { lastSync: null, pending: 0 },
    syncNow: () => {},
  };
  await wrap(<Cuenta />);
  expect(
    await screen.findByRole('button', {
      name: 'Invitar a un compañero. Aún no has invitado a nadie',
    }),
  ).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Ajustes' })).toBeOnTheScreen();
  // Las preferencias ya no están en Cuenta, sino en Ajustes.
  expect(screen.queryByText('Preferencias')).toBeNull();
  await mockStore.setSetting('invitacion_compartida', '1');
  await wrap(<Cuenta />);
  expect(await screen.findByRole('button', { name: 'Invitar a un compañero' })).toBeOnTheScreen();
});

test('perfil: al tocar la foto se editan nombre y usuario, que se limpian al guardar', async () => {
  mockAuth = {
    auth: null,
    session: null,
    status: { lastSync: null, pending: 0 },
    syncNow: () => {},
  };
  await wrap(<Cuenta />);
  await fireEvent.press(await screen.findByRole('button', { name: /^Editar perfil/ }));
  await fireEvent.changeText(screen.getByLabelText('Nombre'), '  Ana   García ');
  await fireEvent.changeText(screen.getByLabelText('Usuario'), '@Ana.G');
  expect(screen.getByLabelText('Usuario').props.value).toBe('anag');
  await fireEvent.press(screen.getByRole('button', { name: 'Guardar' }));
  expect(await screen.findByText('Ana García')).toBeOnTheScreen();
  expect(screen.getByText('@anag')).toBeOnTheScreen();
});

test('perfil: un usuario demasiado corto no se puede guardar', async () => {
  mockAuth = {
    auth: null,
    session: null,
    status: { lastSync: null, pending: 0 },
    syncNow: () => {},
  };
  await wrap(<Cuenta />);
  await fireEvent.press(await screen.findByRole('button', { name: /^Editar perfil/ }));
  await fireEvent.changeText(screen.getByLabelText('Usuario'), 'ab');
  expect(screen.getByText('Mínimo 3 caracteres.')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Guardar' })).toBeDisabled();
});
