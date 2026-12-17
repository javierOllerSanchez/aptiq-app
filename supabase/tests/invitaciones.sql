-- Fase 10 · F3 · Prueba de las invitaciones (CRE-03, NFR-06).
--
-- Usuarios de prueba: A invita; B, C y D son invitados. Todo ocurre dentro de una transacción que
-- se deshace al final: no deja datos. Si algo falla, lanza una excepción con el motivo.

begin;

insert into auth.users (id, aud, role, email)
values
  ('00000000-0000-4000-8000-0000000001a1', 'authenticated', 'authenticated', 'inv-a@aptiq.test'),
  ('00000000-0000-4000-8000-0000000001b1', 'authenticated', 'authenticated', 'inv-b@aptiq.test'),
  ('00000000-0000-4000-8000-0000000001c1', 'authenticated', 'authenticated', 'inv-c@aptiq.test'),
  ('00000000-0000-4000-8000-0000000001d1', 'authenticated', 'authenticated', 'inv-d@aptiq.test');

do $$
declare
  a constant uuid := '00000000-0000-4000-8000-0000000001a1';
  b constant uuid := '00000000-0000-4000-8000-0000000001b1';
  c constant uuid := '00000000-0000-4000-8000-0000000001c1';
  d constant uuid := '00000000-0000-4000-8000-0000000001d1';
  codigo_a text;
  r record;
begin
  -- El código es estable y tiene el formato.
  codigo_a := public.invitacion_codigo_de(a);
  if codigo_a !~ '^APTIQ-[A-HJ-NP-Z2-9]{4}$' or public.invitacion_codigo_de(a) <> codigo_a then
    raise exception 'Código mal formado o distinto en la segunda llamada: %', codigo_a;
  end if;

  -- Ni un código que no existe ni el propio.
  select * into r from public.invitacion_usar(b, 'APTIQ-0000');
  if r.estado <> 'no_existe' then raise exception 'Código inexistente aceptado: %', r.estado; end if;
  select * into r from public.invitacion_usar(a, codigo_a);
  if r.estado <> 'propio' then raise exception 'Se puede usar el código propio: %', r.estado; end if;

  -- B lo usa (en minúsculas y con espacios): queda pendiente hasta hacer el test y una sesión.
  select * into r from public.invitacion_usar(b, ' ' || lower(codigo_a) || ' ');
  if r.estado <> 'pendiente' or cardinality(r.premiar) <> 0 then
    raise exception 'Sin test ni sesión debería quedar pendiente: %', r.estado;
  end if;
  insert into public.sesion (user_id, id, creada, preguntas) values (b, 'test-1', now(), '[]');
  select * into r from public.invitacion_usar(b, codigo_a);
  if r.estado <> 'pendiente' then raise exception 'Solo con el test no debería premiar'; end if;

  -- Con test y sesión: un día para cada uno.
  insert into public.sesion (user_id, id, creada, preguntas) values (b, 'p-1', now(), '[]');
  select * into r from public.invitacion_usar(b, codigo_a);
  if r.estado <> 'premiada' or not (r.premiar @> array[a, b] and cardinality(r.premiar) = 2) then
    raise exception 'Debería premiar a los dos: % %', r.estado, r.premiar;
  end if;

  -- Hasta que se entrega, se vuelve a pedir; después, ya no.
  perform public.invitacion_entregado(b, b);
  select * into r from public.invitacion_usar(b, codigo_a);
  if r.premiar <> array[a] then raise exception 'Solo debería quedar A por entregar: %', r.premiar; end if;
  perform public.invitacion_entregado(b, a);
  select * into r from public.invitacion_usar(b, codigo_a);
  if r.estado <> 'premiada' or cardinality(r.premiar) <> 0 then
    raise exception 'Un código no se premia dos veces: % %', r.estado, r.premiar;
  end if;

  -- B no puede usar otro código después.
  select * into r from public.invitacion_usar(b, public.invitacion_codigo_de(c));
  if r.estado <> 'otro' then raise exception 'Se pueden usar dos códigos: %', r.estado; end if;
end;
$$;

-- Tope: 6 invitados más para A (7 en total con B); D, el octavo, cumple pero A no recibe más.
insert into auth.users (id, aud, role, email)
select ('00000000-0000-4000-8000-0000000002' || lpad(i::text, 2, '0'))::uuid,
       'authenticated', 'authenticated', 'inv-x' || i || '@aptiq.test'
from generate_series(1, 6) i;
insert into public.invitacion (invitado, invitador, premiada, premio_invitado, premio_invitador)
select ('00000000-0000-4000-8000-0000000002' || lpad(i::text, 2, '0'))::uuid,
       '00000000-0000-4000-8000-0000000001a1', now(), 'dado', 'dado'
from generate_series(1, 6) i;

do $$
declare
  a constant uuid := '00000000-0000-4000-8000-0000000001a1';
  d constant uuid := '00000000-0000-4000-8000-0000000001d1';
  r record;
begin
  if public.invitacion_premios_del_ano(a) <> 7 then
    raise exception 'A debería tener 7 días este año: %', public.invitacion_premios_del_ano(a);
  end if;
  insert into public.sesion (user_id, id, creada, preguntas)
  values (d, 'test-1', now(), '[]'), (d, 'p-1', now(), '[]');
  select * into r from public.invitacion_usar(d, public.invitacion_codigo_de(a));
  if r.estado <> 'premiada' or r.premiar <> array[d] then
    raise exception 'Con A en el tope solo D recibe el día: % %', r.estado, r.premiar;
  end if;
  if (select premio_invitador from public.invitacion where invitado = d) <> 'tope' then
    raise exception 'El lado de A debería quedar en tope';
  end if;
end;
$$;

-- La app (clave pública o con sesión) no ve las tablas ni llama a las funciones.
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-0000000001b1","role":"authenticated"}', true);
do $$
begin
  begin
    perform 1 from public.invitacion;
    raise exception 'Un usuario puede leer invitaciones';
  exception when insufficient_privilege then null;
  end;
  begin
    perform 1 from public.invitacion_codigo;
    raise exception 'Un usuario puede leer códigos';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.invitacion_usar('00000000-0000-4000-8000-0000000001b1', 'APTIQ-AAAA');
    raise exception 'Un usuario puede llamar a invitacion_usar';
  exception when insufficient_privilege then null;
  end;
end;
$$;
reset role;

set local role anon;
do $$
begin
  perform public.invitacion_codigo_de('00000000-0000-4000-8000-0000000001a1');
  raise exception 'Sin sesión se puede crear un código';
exception when insufficient_privilege then null;
end;
$$;
reset role;

select 'invitaciones: todo correcto' as resultado;
rollback;
