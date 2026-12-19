# Fase 11 · Calidad de los psicotécnicos (fase A de `psicotecnicos-completo.md`)

Estado: **plan pendiente de confirmación del propietario** (2026-12-19).
Rama prevista: `fase-11-calidad-psicotecnicos`, creada desde `main` cuando la fase 10 esté fusionada y aprobada (`CLAUDE.md`: no se empieza una fase sin la anterior cerrada).

Skills: `aptiq-generator` (manda), `aptiq-exam-profile`. Revisores: `revisor-contenido` y `verificador-fase`.

## Objetivo

Que ninguna pregunta se pueda acertar sin resolverla y que la dificultad y el tiempo de cada nivel se parezcan al examen real.

## Tareas

### T1 · Batería común de pistas (pruebas primero)

En `packages/engine/test/suite.ts`, una prueba para **todos** los generadores y niveles, con 1.000 preguntas, que mide cuántas veces acierta cada estrategia de adivinar sin resolver. Ninguna puede superar el azar más un margen fijo, anotado en la prueba y nunca bajado para que pase.

| Estrategia | Origen |
| --- | --- |
| Elegir de la pareja de opciones más cercana entre sí | `revisor-contenido`: «multiplicaYSuma» 96 %, geométrica nivel 2 87 %, tercer orden nivel 5 88 % |
| Elegir la del punto medio de dos opciones equidistantes | Multiplicación nivel 1, segundo orden, reglas de tres: 40–60 % |
| En porcentajes, la que tiene su doble o su mitad entre las opciones | 57–62 % |
| En códigos de cifras, el patrón de los distractores de dos errores | 51–73 % |
| Las ya vigiladas: puesto por valor, centro de errores, consenso, la que más se repite, la figura distinta | Fases 2, 3 y 8 |

Primero se escribe la prueba y se comprueba que **falla** con los datos actuales.

### T2 · Montaje de opciones en `build.ts`

Corregir la causa una sola vez, en el montaje común: al elegir distractores se descartan los conjuntos que dejan la correcta en la pareja más cercana, en el punto medio o con su doble o su mitad. En su lugar se prueba otra combinación de errores verosímiles de la misma familia. Si no hay combinación válida, se reintenta con otra semilla, como ya hace el generador.

Se sube la `version` de cada generador cuya salida cambie y se actualizan sus instantáneas.

### T3 · Distractores poco creíbles

Revisar los que marcó el revisor: «Solo ves la primera diferencia», «Sumas la nueva diferencia al penúltimo», «Das un paso de más» en «multiplicaYSuma», y en las series de letras «cuentas una o dos letras de más o de menos». Se cambian por errores típicos reales, cada uno con su explicación.

### T4 · Calibrar el nivel 5

Comparar el nivel 5 de `NUM.SERIE`, `NUM.CALC` y `VER.SINON` con las preguntas más difíciles del cuestionario oficial de Auxiliar Administrativo 2026. Solo se comparan la regla y el tamaño de los números; no se copia nada. Se anota el resultado en `profiles/analysis/` y, si hace falta, se ajustan los parámetros del nivel.

### T5 · Tiempos esperados

Ritmo oficial de Guardia Civil: 55 minutos para 80 preguntas, unos 41 segundos por pregunta con la lectura de instrucciones incluida (BOE-A-2026-9982, base 6.1.2.a). Hoy los niveles 4 y 5 esperan entre 45 y 75 segundos.

- Una prueba comprueba que un simulacro de Guardia Civil, con la mezcla de entrenamiento y el nivel medio de un usuario, cabe en 55 minutos.
- Se ajusta `segundosEsperados` en `taxonomy.ts`, manteniendo la nota del archivo: son una estimación que se calibra con datos reales de uso, no un dato oficial.

## Pruebas y cierre

- `pnpm typecheck`, `pnpm lint`, `pnpm test` y `pnpm test:stress` (10.000 por tipo y nivel).
- `revisor-contenido` sobre todos los generadores tocados.
- Muestras nuevas en `docs/muestras/` de los tipos cuya salida cambie.
- `verificador-fase` y `/cerrar-fase 11`.

## Criterio de aceptación

1. Ninguna estrategia de la batería supera el azar más el margen en ningún tipo ni nivel.
2. Unicidad, determinismo y volumen en verde.
3. El simulacro de Guardia Civil cabe en su tiempo oficial con el nivel medio.
4. Nivel 5 documentado frente al cuestionario oficial.

## Fuera de esta fase

Los tipos nuevos (fase B), el formato de cuadernillo (fase C) y las funciones (fase E).
