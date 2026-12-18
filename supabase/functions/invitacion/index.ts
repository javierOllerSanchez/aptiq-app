// Fase 10 · F3 · Invitaciones (CRE-03).
//
// POST { accion: 'codigo' }          → { codigo, companeros }   el código propio (se crea la
//                                      primera vez) y cuántos invitados ya han empezado (logros).
// POST { accion: 'usar', codigo }    → { estado }   usa un código o vuelve a comprobar el ya usado.
//
// Las reglas (un código por persona, nunca el propio, test y sesión hechos, tope de 7 al año) viven
// en SQL (`invitacion_usar`). Aquí solo se identifica al usuario por su token y se entrega el día de
// Premium en RevenueCat con la clave secreta, que nunca sale del servidor (NFR-06).
import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2.119.0';

const DIA = 86_400_000;
// Proyecto «Aptiq» y permiso `premium` de RevenueCat (no son secretos; la clave sí, y va en los secretos).
const PROYECTO = 'proj9c790eff';
const PERMISO = 'entla51e7bf202';

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

/** Alarga el Premium un día desde que acabe el actual (o desde ahora). API v2 de RevenueCat. */
async function darDia(userId: string): Promise<boolean> {
  const clave = Deno.env.get('REVENUECAT_SECRET_KEY');
  if (!clave) return false;

  const base = `https://api.revenuecat.com/v2/projects/${PROYECTO}/customers`;
  const headers = { Authorization: `Bearer ${clave}`, 'Content-Type': 'application/json' };
  const cliente = `${base}/${encodeURIComponent(userId)}`;

  let r = await fetch(cliente, { headers });
  if (r.status === 404) {
    // Aún no ha abierto la app con su cuenta: se crea el cliente con el mismo id que usa la app.
    const alta = await fetch(base, { method: 'POST', headers, body: JSON.stringify({ id: userId }) });
    if (!alta.ok && alta.status !== 409) return false;
    r = await fetch(cliente, { headers });
  }
  if (!r.ok) return false;

  const datos = (await r.json()) as {
    active_entitlements?: { items?: { entitlement_id: string; expires_at: number | null }[] };
  };
  const actual = datos.active_entitlements?.items?.find((e) => e.entitlement_id === PERMISO);
  if (actual && actual.expires_at === null) return true; // Premium sin fin: no hay nada que alargar.
  const desde = Math.max(Date.now(), actual?.expires_at ?? 0);

  const dar = await fetch(`${cliente}/actions/grant_entitlement`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ entitlement_id: PERMISO, expires_at: desde + DIA }),
  });
  return dar.ok;
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json(405, { error: 'metodo_no_permitido' });

  const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) return json(401, { error: 'sin_sesion' });

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) return json(401, { error: 'sin_sesion' });
  const yo = data.user.id;

  const cuerpo = (await req.json().catch(() => ({}))) as { accion?: string; codigo?: unknown };

  if (cuerpo.accion === 'codigo') {
    const { data: codigo, error: e } = await admin.rpc('invitacion_codigo_de', { p_user: yo });
    if (e) return json(500, { error: 'sin_codigo' });
    // Compañeros que usaron tu código y ya cumplieron las condiciones (logros de invitar).
    const { count } = await admin
      .from('invitacion')
      .select('invitado', { count: 'exact', head: true })
      .eq('invitador', yo)
      .not('premiada', 'is', null);
    return json(200, { codigo, companeros: count ?? null });
  }

  if (cuerpo.accion === 'usar' && typeof cuerpo.codigo === 'string' && cuerpo.codigo.length <= 32) {
    const { data: filas, error: e } = await admin.rpc('invitacion_usar', {
      p_invitado: yo,
      p_codigo: cuerpo.codigo,
    });
    const fila = (filas as { estado: string; premiar: string[] }[] | null)?.[0];
    if (e || !fila) return json(500, { error: 'no_comprobada' });

    let entregados = true;
    for (const persona of fila.premiar) {
      if (await darDia(persona).catch(() => false)) {
        await admin.rpc('invitacion_entregado', { p_invitado: yo, p_user: persona });
      } else {
        entregados = false; // queda en 'dar' y se reintenta en la siguiente llamada
      }
    }
    return json(200, { estado: entregados ? fila.estado : 'pendiente' });
  }

  return json(400, { error: 'peticion_no_valida' });
});
