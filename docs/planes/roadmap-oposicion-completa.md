# Roadmap · De «app de psicotécnicos» a «la oposición completa»

Estado: **propuesta, pendiente de aprobación del propietario** (2026-12-19).

## Objetivo

Que cada perfil de examen de Aptiq (Guardia Civil, Policía Nacional y Auxiliar Administrativo) cubra **todas las pruebas de su oposición**, no solo los psicotécnicos. Sigue siendo una sola app con la misma lógica: papel, tinta y subrayador; práctica diaria; explicación paso a paso; simulacro con el formato oficial. Y sigue siendo más barata que la competencia.

## Reglas que no cambian

- Cada prueba, puntuación, marca mínima o tiempo se toma del **BOE o de la convocatoria oficial**, citando la fuente. Lo que no esté confirmado se muestra como «Pendiente de confirmar».
- **Ninguna pregunta se copia** de un examen oficial ni de una academia.
- Las preguntas que no se pueden generar por código (temario, inglés, verbales) se redactan como borrador y **solo se publican tras aprobarlas una persona** en el panel interno.
- Toda pregunta lleva explicación, el error de cada opción y un truco.
- Las leyes (Constitución, leyes orgánicas…) no tienen derechos de autor en España (art. 13 de la Ley de Propiedad Intelectual). Se puede citar el artículo literal en la explicación.

## Qué pruebas tiene cada oposición

Primero se confirma con la fuente oficial, en la fase 11. Esto es lo que se espera encontrar:

| Prueba | Guardia Civil | Policía Nacional | Auxiliar Administrativo |
| --- | --- | --- | --- |
| Psicotécnicos (aptitudes) | Sí, **ya lo tenemos** | Sí, **ya lo tenemos** | Sí, **ya lo tenemos** |
| Temario (conocimientos) | Sí | Sí | Sí |
| Ortografía | Sí | Por confirmar | No |
| Inglés | Sí | Por confirmar | No |
| Personalidad y entrevista | Sí | Sí | No |
| Pruebas físicas | Sí | Sí | No |
| Ofimática (Word, Excel…) | No | No | Sí |
| Reconocimiento médico | Sí (solo guía) | Sí (solo guía) | No |

## Cómo encaja en la app: «módulos»

Una sola idea organiza todo: **la oposición es un mapa de módulos**.

- **Inicio** sigue mostrando la «Sesión de hoy». Ahora la sesión mezcla los módulos según lo que te falte (por ejemplo, 10 psicotécnicos, 8 de temario y 5 de ortografía), con el mismo diseño de pregunta v2.
- **Nueva pestaña «Oposición»**: el mapa de módulos de tu perfil, cada uno con su barra de dominio, su nivel y «a reforzar». Sustituye a la lista actual de aptitudes y la incluye.
- **Mismo formato de pregunta** para todo lo que sea test: fichas, sello, regla, paso a paso y reportar error. Se añaden formas nuevas de presentar datos: artículo de ley, frase con hueco y captura de Excel.
- **Módulos que no son test** (físicas, entrevista) usan tarjetas y registros con el mismo sistema visual, sin colores ni estilos nuevos.
- **Simulacro completo**: el examen entero con su orden, tiempos y puntuación oficial, además del simulacro de psicotécnicos que ya existe.
- **Plan hasta el examen**: pones la fecha y la app reparte la carga de cada módulo. Enlaza con el pase de 6 y 12 meses y con PAY-04, que estaba aplazado.

### Gratis y Premium

- **Gratis:** todos los módulos, hasta el nivel 2 y con el límite diario actual. Es la misma regla que hoy, aplicada a todo.
- **Premium:** todo sin límite, simulacro completo, plan hasta el examen y repaso de fallos.
- Precio: se mantiene (mensual 4,99 €, 6 meses 19,99 €, 12 meses 29,99 €) hasta tener el temario completo. **Decisión del propietario:** si sube al terminar el roadmap. Seguiría por debajo de la competencia (15–30 €/mes).

## Fases

Cada fase sigue el método de siempre: plan en `docs/planes/`, rama propia, pruebas primero en el motor, revisores y cierre con `/cerrar-fase`.

| Fase | Qué entrega | Perfiles | Esfuerzo | Por qué en este orden |
| --- | --- | --- | --- | --- |
| **11 · Base multimódulo** | Perfiles ampliados con todas las pruebas y sus fuentes; modelo de «módulo» en el motor y en la base de datos; pestaña Oposición; sesión de hoy mezclada; plan hasta el examen (PAY-04) | Los 3 | Medio | Todo lo demás se apoya en esto |
| **12 · Pruebas físicas** | Marcas mínimas oficiales por edad y sexo, con su fuente; registro de tus marcas; progreso; plan semanal; recordatorios | GC, PN | Bajo | Mucho valor visible sin crear preguntas |
| **13 · Ortografía** | Generador por reglas (tildes, b/v, g/j, h, homófonos…) con la regla de la RAE en la explicación | GC, PN si se confirma | Medio | Se genera por código, como los psicotécnicos |
| **14 · Temario I: común** | Motor de preguntas de legislación con revisión en el panel; Constitución y temas comunes a los tres perfiles | Los 3 | Alto | El temario es lo que más pesa en la nota; se empieza por lo compartido |
| **15 · Simulacro completo** | Examen entero con orden, tiempos, penalización y nota oficial de cada perfil; resultado por módulo | Los 3 | Medio | Necesita al menos temario y psicotécnicos |
| **16 · Temario II: específico** | Temas propios de cada cuerpo (por ejemplo, Guardia Civil y Policía: Derecho Penal y Seguridad; Auxiliar: Administración y procedimiento) | Cada uno | Muy alto | Se reparte por temas en varias entregas |
| **17 · Inglés** | Gramática y vocabulario redactados y revisados, nivel de la convocatoria | GC (y PN si se confirma) | Alto | Contenido escrito a mano y revisado |
| **18 · Ofimática** | Preguntas con capturas de Word y Excel dibujadas por la app (sin capturas de Microsoft) | Auxiliar | Medio | Solo afecta a un perfil |
| **19 · Personalidad y entrevista** | Guía oficial de la prueba, preparación del biodata y preguntas de entrevista con consejos; **sin inventar puntuaciones** de personalidad | GC, PN | Bajo | Valor alto y poco contenido |
| **20 · Comunidad** | Ranking anónimo por percentil en simulacros y avisos de convocatoria (BOE) | Los 3 | Medio | Motiva y da motivos para volver |

Cada fase de contenido termina con sus muestras en `docs/muestras/` y la revisión de `revisor-contenido`.

## Lo que esto cambia por dentro

- **Motor (`packages/engine`):** nuevo tipo `Modulo` y taxonomía ampliada (`ORT.*`, `TEM.*`, `ING.*`, `OFI.*`). Las preguntas generadas siguen el contrato actual (generador + solucionador). Las redactadas se guardan como banco con estado `draft` → `approved`.
- **Base de datos (Supabase):** banco de preguntas redactadas con su estado y su revisor, y marcas físicas del usuario (con RLS). Todo en la UE.
- **Panel interno (`apps/admin`):** cola de aprobación por módulo y tema; ya existe para los verbales y se amplía.
- **Tiendas:** actualizar la descripción y las capturas al añadir cada módulo grande.

## Riesgos

| Riesgo | Cómo se controla |
| --- | --- |
| El temario es enorme y cambia con cada convocatoria | Se empieza por lo común, cada tema cita su ley y su fecha, y el revisor lo comprueba en cada convocatoria nueva |
| Errores de contenido en preguntas redactadas | Aprobación humana obligatoria, botón de reportar y retirada rápida desde el panel |
| La app se vuelve compleja | Un solo patrón de pregunta y una pestaña Oposición; nada de pantallas especiales por módulo salvo físicas |
| Datos sin fuente (marcas, puntuación) | Validación del perfil: un dato sin fuente oficial es `null` y se muestra «Pendiente de confirmar» |

## Decisiones pendientes del propietario

1. ¿Aprobar este orden de fases?
2. ¿Sacar la beta ya con los psicotécnicos y añadir los módulos con actualizaciones (recomendado), o esperar a tener más módulos?
3. ¿Revisa el contenido redactado una persona experta (por ejemplo, un preparador o un opositor aprobado) o lo revisa el propietario?
4. Precio al terminar el temario: ¿mantener o subir?
