import { fireEvent, render, screen } from '@testing-library/react-native';

import { InvitarVentana } from './invitar-ventana';
import { type DiaRacha, RachaVentana } from './racha';
import { piezas, Rotulo } from './rotulo';
import { StreakChip } from './reward';
import { withSafeArea } from './test-utils';

const semana: DiaRacha[] = [
  { letra: 'L', nombre: 'lunes', estado: 'antes', hoy: false },
  { letra: 'M', nombre: 'martes', estado: 'fallo', hoy: false },
  { letra: 'X', nombre: 'miércoles', estado: 'racha', hoy: false },
  { letra: 'J', nombre: 'jueves', estado: 'racha', hoy: true },
  { letra: 'V', nombre: 'viernes', estado: 'vacio', hoy: false },
  { letra: 'S', nombre: 'sábado', estado: 'vacio', hoy: false },
  { letra: 'D', nombre: 'domingo', estado: 'vacio', hoy: false },
];

test('la ventana de la racha anuncia la racha y la semana, y se cierra con «Seguir»', async () => {
  const onClose = jest.fn();
  await render(
    withSafeArea(
      <RachaVentana visible dias={2} semana={semana} fecha="Jue 17 dic" onClose={onClose} />,
    ),
  );
  expect(screen.getByLabelText('Racha de 2 días seguidos')).toBeTruthy();
  expect(screen.getByText('Nº 0002')).toBeTruthy();
  expect(
    screen.getByLabelText(
      'Racha esta semana: miércoles y jueves. Sin practicar: martes. Racha anterior: lunes',
    ),
  ).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Seguir' }));
  expect(onClose).toHaveBeenCalledTimes(1);
});

test('cerrada, la ventana no pinta nada', async () => {
  await render(
    withSafeArea(
      <RachaVentana
        visible={false}
        dias={2}
        semana={semana}
        fecha="Jue 17 dic"
        onClose={() => {}}
      />,
    ),
  );
  expect(screen.queryByText('Días seguidos')).toBeNull();
});

test('la racha de la cabecera avisa si hoy aún no has practicado', async () => {
  await render(<StreakChip dias={3} hoy={false} />);
  expect(screen.getByLabelText('Racha de 3 días. Practica hoy para mantenerla')).toBeTruthy();
});

test('la ventana para invitar enseña el código y comparte o se cierra', async () => {
  const onCompartir = jest.fn();
  const onClose = jest.fn();
  await render(
    withSafeArea(
      <InvitarVentana visible codigo="APTIQ-7KQ2" onCompartir={onCompartir} onClose={onClose} />,
    ),
  );
  expect(screen.getByLabelText('Tu código: A P T I Q - 7 K Q 2')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Compartir código' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Ahora no' }));
  expect(onCompartir).toHaveBeenCalledTimes(1);
  expect(onClose).toHaveBeenCalledTimes(1);
});

test('los rótulos se dibujan con las piezas del logotipo y se leen con su nombre', async () => {
  expect(piezas('historial').puntos).toHaveLength(2); // dos «i», cada una con su punto
  expect(() => piezas('inicio!')).toThrow('Letra sin dibujar');
  await render(<Rotulo texto="cuenta" marcada={5} etiqueta="Cuenta" />);
  expect(screen.getByRole('header', { name: 'Cuenta' })).toBeTruthy();
});
