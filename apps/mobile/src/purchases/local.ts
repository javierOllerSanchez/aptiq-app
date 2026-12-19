import { type Oferta, type Plan, PLAN_GRATIS, type PurchasesApi } from './api';

/**
 * Precios decididos por el propietario (2026-12-19): mensual y pases de 6 y 12 meses, sin prueba.
 * Solo para el modo local: en la tienda los pone RevenueCat.
 */
export const OFERTAS_LOCALES: Oferta[] = [
  { id: 'seis-meses', periodo: 'seis-meses', precio: '19,99 €', porMes: '3,33 €', prueba: false },
  { id: 'doce-meses', periodo: 'doce-meses', precio: '29,99 €', porMes: '2,50 €', prueba: false },
  { id: 'mensual', periodo: 'mensual', precio: '4,99 €', porMes: null, prueba: false },
];

/**
 * Compras de mentira para desarrollo y pruebas, sin tiendas ni RevenueCat.
 * shortcut: el estado vive en memoria y se pierde al cerrar la app; se sustituye por RevenueCat al tener sus claves.
 */
export function createLocalPurchases(inicial: Plan = PLAN_GRATIS): PurchasesApi {
  let plan = inicial;
  const oyentes = new Set<(p: Plan) => void>();
  const cambiar = (p: Plan) => {
    plan = p;
    oyentes.forEach((cb) => cb(p));
    return p;
  };
  return {
    plan: async () => plan,
    ofertas: async () => OFERTAS_LOCALES,
    comprar: async (id) => {
      const o = OFERTAS_LOCALES.find((x) => x.id === id);
      if (!o) return { resultado: 'error', plan };
      const renueva = o.periodo === 'mensual' || o.periodo === 'anual';
      // La oferta con prueba empieza en prueba de 7 días, como en la tienda (para probar PAY-05).
      const prueba = o.prueba
        ? { prueba: true, hasta: Date.now() + 7 * 86_400_000 }
        : { hasta: null };
      return {
        resultado: 'ok',
        plan: cambiar({ premium: true, renueva, gestionUrl: null, ...prueba }),
      };
    },
    restaurar: async () => plan,
    usuario: async () => plan,
    escuchar: (cb) => {
      oyentes.add(cb);
      return () => oyentes.delete(cb);
    },
  };
}
