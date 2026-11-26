import type { Periodo, Plan } from './api';

const DIA = 86_400_000;

/**
 * Pase que mejor encaja con lo que falta para el examen (PAY-04): hasta 3 meses, el de 3; hasta 6,
 * el de 6; si falta más, el anual. Sin fecha de examen, ninguno.
 */
export function paseParaExamen(
  diasExamen: number | null,
): { periodo: Periodo; meses: number } | null {
  if (diasExamen === null || diasExamen < 0) return null;
  const meses = Math.max(1, Math.ceil(diasExamen / 30));
  return { periodo: meses <= 3 ? 'tres-meses' : meses <= 6 ? 'seis-meses' : 'anual', meses };
}

/** Momento del aviso de fin de prueba (PAY-05): un día antes de que acabe; null si ya pasó o no hay prueba. */
export function avisoFinPrueba(plan: Plan, ahora: number): number | null {
  if (!plan.prueba || plan.hasta === null) return null;
  const t = plan.hasta - DIA;
  return t > ahora ? t : null;
}
