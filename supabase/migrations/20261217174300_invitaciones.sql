-- Fase 10 · F3 · Invitaciones (CRE-03).
--
-- Cada persona con cuenta tiene un código propio («APTIQ-7KQ2»). Quien lo usa queda como invitado
-- de su dueño. Cuando el invitado ha hecho el test de nivel y su primera sesión de práctica, cada
-- uno recibe 1 día de Premium, con un tope de 7 al año por persona.
--
-- Solo la función `invitacion` (clave de servicio) toca estas tablas: la app no las lee ni las
-- escribe, y las funciones no se pueden llamar con la clave pública.

create table public.invitacion_codigo (
  user_id uuid primary key references auth.users (id) on delete cascade,
  -- Sin 0, O, 1 ni I: no se confunden al dictarlo.
  codigo text not null unique check (codigo ~ '^APTIQ-[A-HJ-NP-Z2-9]{4}$'),
  creado timestamptz not null default now()
);

-- Una invitación por invitado: la clave primaria impide usar dos códigos.
create table public.invitacion (
  invitado uuid primary key references auth.users (id) on delete cascade,
  invitador uuid not null references auth.users (id) on delete cascade,
  creada timestamptz not null default now(),
  -- Momento en que se cumplieron las condiciones; los premios se deciden entonces.
  premiada timestamptz,
  -- 'dar': pendiente de entregar en RevenueCat; 'dado': entregado; 'tope': ya tenía 7 este año.
  premio_invitado text check (premio_invitado in ('dar', 'dado', 'tope')),
  premio_invitador text check (premio_invitador in ('dar', 'dado', 'tope')),
  check (invitado <> invitador),
  check ((premiada is null) = (premio_invitado is null) and (premiada is null) = (premio_invitador is null))
);

-- Contar los premios del año de una persona como invitadora.
create index invitacion_invitador_idx on public.invitacion (invitador, premiada);

alter table public.invitacion_codigo enable row level security;
alter table public.invitacion_codigo force row level security;
alter table public.invitacion enable row level security;
alter table public.invitacion force row level security;
revoke all on public.invitacion_codigo, public.invitacion from anon, authenticated;

-- Código de la persona; lo crea la primera vez.
create function public.invitacion_codigo_de(p_user uuid)
returns text
language plpgsql
set search_path = ''
as $$
declare
  alfabeto constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  c text;
begin
  for intento in 1..20 loop
    select codigo into c from public.invitacion_codigo where user_id = p_user;
    if c is not null then
      return c;
    end if;
    c := 'APTIQ-' || (select string_agg(substr(alfabeto, 1 + floor(random() * 32)::int, 1), '')
                      from generate_series(1, 4));
    -- Si el código ya es de otro, no inserta nada y se prueba con otro.
    insert into public.invitacion_codigo (user_id, codigo) values (p_user, c) on conflict do nothing;
  end loop;
  raise exception 'No se ha podido crear un código de invitación';
end;
$$;

-- Premios entregados o pendientes de una persona en los últimos 365 días.
create function public.invitacion_premios_del_ano(p_user uuid)
returns bigint
language sql
stable
set search_path = ''
as $$
  select count(*) from public.invitacion
  where premiada > now() - interval '365 days'
    and ((invitado = p_user and premio_invitado in ('dar', 'dado'))
      or (invitador = p_user and premio_invitador in ('dar', 'dado')));
$$;

-- Usa un código (o vuelve a comprobar el ya usado) y, si se cumplen las condiciones, decide los
-- premios. Devuelve el estado y las personas a las que hay que entregar el día en RevenueCat.
-- Estados: no_existe, propio, otro (ya usó otro código), pendiente, premiada, tope.
create function public.invitacion_usar(p_invitado uuid, p_codigo text)
returns table (estado text, premiar uuid[])
language plpgsql
set search_path = ''
as $$
declare
  v_dueno uuid;
  v_inv public.invitacion;
begin
  select user_id into v_dueno from public.invitacion_codigo where codigo = upper(btrim(p_codigo));
  select * into v_inv from public.invitacion where invitado = p_invitado for update;

  if v_inv.invitado is null then
    if v_dueno is null then
      return query select 'no_existe', '{}'::uuid[];
      return;
    end if;
    if v_dueno = p_invitado then
      return query select 'propio', '{}'::uuid[];
      return;
    end if;
    insert into public.invitacion (invitado, invitador) values (p_invitado, v_dueno)
    on conflict (invitado) do nothing;
    select * into v_inv from public.invitacion where invitado = p_invitado for update;
  end if;

  if v_inv.invitador is distinct from v_dueno then
    return query select 'otro', '{}'::uuid[];
    return;
  end if;

  if v_inv.premiada is null then
    -- Condiciones: test de nivel y una sesión de práctica, ya subidos (frena las cuentas falsas).
    if not (exists (select 1 from public.sesion where user_id = p_invitado and id like 'test-%')
        and exists (select 1 from public.sesion where user_id = p_invitado and id like 'p-%')) then
      return query select 'pendiente', '{}'::uuid[];
      return;
    end if;
    -- Un invitador con varios invitados a la vez no supera el tope por una carrera.
    perform pg_advisory_xact_lock(hashtextextended(v_inv.invitador::text, 0));
    update public.invitacion set
      premiada = now(),
      premio_invitado = case when public.invitacion_premios_del_ano(invitado) < 7 then 'dar' else 'tope' end,
      premio_invitador = case when public.invitacion_premios_del_ano(invitador) < 7 then 'dar' else 'tope' end
    where invitado = p_invitado
    returning * into v_inv;
  end if;

  return query select
    case when v_inv.premio_invitado = 'tope' then 'tope' else 'premiada' end,
    array_remove(array[
      case when v_inv.premio_invitado = 'dar' then v_inv.invitado end,
      case when v_inv.premio_invitador = 'dar' then v_inv.invitador end
    ], null);
end;
$$;

-- Marca como entregado el día de una persona en una invitación.
create function public.invitacion_entregado(p_invitado uuid, p_user uuid)
returns void
language sql
set search_path = ''
as $$
  update public.invitacion set
    premio_invitado = case when invitado = p_user and premio_invitado = 'dar' then 'dado' else premio_invitado end,
    premio_invitador = case when invitador = p_user and premio_invitador = 'dar' then 'dado' else premio_invitador end
  where invitado = p_invitado;
$$;

revoke all on function public.invitacion_codigo_de(uuid) from public, anon, authenticated;
revoke all on function public.invitacion_premios_del_ano(uuid) from public, anon, authenticated;
revoke all on function public.invitacion_usar(uuid, text) from public, anon, authenticated;
revoke all on function public.invitacion_entregado(uuid, uuid) from public, anon, authenticated;
grant execute on function public.invitacion_codigo_de(uuid) to service_role;
grant execute on function public.invitacion_premios_del_ano(uuid) to service_role;
grant execute on function public.invitacion_usar(uuid, text) to service_role;
grant execute on function public.invitacion_entregado(uuid, uuid) to service_role;
