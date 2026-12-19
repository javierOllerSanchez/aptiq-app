# Psicotécnicos completos · tipos, formato y funciones que faltan

Estado: **decidido por el propietario (2026-12-19)**: Aptiq se centra en los psicotécnicos y añade todos los tipos y funciones que faltan para ser lo más profesional y cercano al examen real posible. La oposición completa (temario, físicas…) queda para una versión posterior (`docs/planes/roadmap-oposicion-completa.md`).

Investigación hecha el 2026-12-19. Las webs comerciales **no son fuente oficial** (`CLAUDE.md`): sirven para saber qué se entrena en el mercado, nunca para afirmar qué sale en un examen ni para copiar preguntas.

## 1. Qué dicen las fuentes oficiales

| Oposición | Qué está confirmado | Fuente |
| --- | --- | --- |
| Auxiliar Administrativo (AGE) | 30 psicotécnicas, 4 opciones, −1/3 por error. Recuento por tipo: ortografía 3, antónimos 3, sinónimos 3, porcentajes y problemas 4, series numéricas 2, ecuaciones 3, **tablas 12** (dos tablas, seis preguntas cada una) | INAP, cuestionario y plantilla 2026 (`profiles/analysis/auxiliar-administrativo-2025.md`) |
| Guardia Civil | 80 preguntas, 55 min (incluida la lectura de instrucciones), 4 opciones, de 0 a 30, mínimo 12. «Test de inteligencia general y/o escalas específicas». **No publica el cuestionario** | BOE-A-2026-9982 |
| Policía Nacional | Uno o varios test, 60 min, fórmula con penalización, de 0 a 10, apto o no apto. «Inteligencia general y específica». **No publica el cuestionario** | BOE-A-2026-15055 |

**Fuentes oficiales por analizar (pendiente):**

| Fuente | Qué hay | Estado |
| --- | --- | --- |
| Policía Municipal de Madrid 2025 (madrid.es, procesos de 561 y 550 plazas) | El Ayuntamiento publica el cuestionario de aptitudes, la plantilla provisional, las instrucciones del ejercicio psicotécnico y los criterios de corrección (aptitud verbal, numérica, espacial, razonamiento y atención-percepción) | El servidor bloquea la descarga automática. El cuestionario A que se pudo abrir es el de conocimientos, no el psicotécnico. Hay que localizar el psicotécnico y contar sus tipos |
| Mossos d'Esquadra 46/21, 46/22 y 46/23 (repositorio de Interior de la Generalitat) | Modelo y solucionario de las pruebas de conocimientos y aptitudes. Según webs de preparación: 80 preguntas de 4 opciones en 35 minutos; aptitudes abstracta, espacial, verbal, numérica y perceptiva | El repositorio bloquea el acceso automático. Hay que abrirlo desde un navegador y contar tipos |

Si se confirman, sirven como **referencia oficial de formato y tipos** para policías en general, aunque no sean Guardia Civil ni Policía Nacional.

## 2. Qué ofrece el mercado

| Plataforma | Tipos | Funciones destacadas | Precio |
| --- | --- | --- | --- |
| [PsicoReto](https://psicoreto.com/) | 107 tipos en 12 aptitudes | Modo aprendizaje y modo examen (hoja de respuestas, omitir, penalización), rapidez, simulacros de 14 cuerpos, diagnóstico de nivel, reto diario, estadísticas, test en PDF, calculadoras de nota | 10 €/mes |
| [OpoMind](https://opomind.app/) | 302 familias en 17 herramientas | **Ejercicios generados sin fin** y paso a paso, simulacro por bloques con APTO/NO APTO, 30 oposiciones, sin conexión, cuadernillo imprimible, juegos | 6,99 €/mes o 4,99 €/mes en el plan anual |
| [Psicotécnica](https://www.psicotecnica.es/) | Bloques: lógico, matemático, series, espacial y mecánico, verbal y administrativo, atención y memoria | PDF resueltos con hoja de respuestas, exámenes cronometrados con comparación frente a otros | No publicado |
| [Red Opositor](https://redopositor.com/psicotecnicos/) | Series, verbal, cálculo, abstracto (matrices, dominó), espacial (cubos, desarrollos, plegado), mecánico | Simulacros de 14 cuerpos con penalización por cuerpo, repaso de fallos, estadísticas, packs en PDF | Pago único de 16,95 € a 38,95 € |
| [OpoRuta](https://oporuta.es/blog/psicotecnicos-oposiciones-guia-completa) | Series, dominós, problemas, atención, matrices | Test a medida (tipo, dificultad y cantidad), simulacros oficiales, plan de 8 semanas | Unos 49,99 €/año (sin comprobar) |

**Consecuencia importante:** OpoMind y Apto ya anuncian ejercicios generados sin repetición. «Preguntas infinitas» **no es una ventaja única**. Lo que nos diferencia: fidelidad al examen oficial con cada dato citado, solucionador que garantiza una sola respuesta correcta, explicación generada desde la regla y diagnóstico del error que repites.

## 3. Tipos de pregunta: lo que tenemos y lo que falta

Hoy: `NUM.SERIE`, `LET.SERIE`, `NUM.CALC`, `COD.CRIPTO`, `VER.ORDEN`, `DAT.COMPARA`, `ESP.GIRO`, `ABS.FIGURAS`, `ESP.CUBO`, `VER.SINON`, `VER.ANALOG`.

Columna «Origen»: **Oficial** si está en un cuestionario oficial ya analizado; **Mercado** si solo lo entrenan academias y apps (se marca en la app como entrenamiento).

| Aptitud | Tipo nuevo | Origen | Cómo se hace | Prioridad |
| --- | --- | --- | --- | --- |
| Numérica | **Interpretación de tablas y gráficos** (varias preguntas sobre los mismos datos) | Oficial (12/30 en Auxiliar) | Generado | 1 |
| Numérica | Ecuaciones de primer grado | Oficial | Generado | 1 |
| Verbal | Ortografía (palabra mal escrita) | Oficial | Generado con lista de palabras y reglas de la RAE | 1 |
| Verbal | Antónimos (separado de sinónimos) | Oficial | Redactado y aprobado | 1 |
| Numérica | Series alfanuméricas y de letras con dos reglas | Mercado | Generado (ampliar `LET.SERIE`) | 2 |
| Numérica | Matrices numéricas | Mercado | Generado | 2 |
| Numérica | Más familias de problemas: regla de tres, repartos, mezclas, velocidades, fracciones | Mercado | Generado (ampliar `NUM.CALC`) | 2 |
| Abstracto | Matrices de figuras 3×3 | Mercado | Generado | 2 |
| Abstracto | Dominós | Mercado | Generado | 2 |
| Abstracto | Naipes y dados | Mercado | Generado | 3 |
| Abstracto | Relojes | Mercado | Generado | 3 |
| Abstracto | Figura diferente y analogías de figuras | Mercado | Generado | 2 |
| Espacial | Plegado de papel, simetrías y reflejos | Mercado | Generado | 2 |
| Espacial | Conteo de cubos y figura idéntica en 3D | Mercado | Generado | 3 |
| Espacial | Puzles (pieza que falta, montar figuras) | Mercado | Generado | 3 |
| Atención | Recuento de símbolos y tachado | Mercado | Generado | 2 |
| Atención | Búsqueda de errores y diferencias (ampliar `DAT.COMPARA`) | Mercado | Generado | 2 |
| Memoria | Memoria visual (lámina, después preguntas) | Mercado | Generado | 3 |
| Mecánico | Engranajes, poleas, palancas, balanzas, vasos comunicantes | Mercado | Generado | 3 |
| Orientación | Mapas, rutas y puntos cardinales | Mercado | Generado | 3 |
| Lógico | Silogismos, verdad y mentira, ordenar por pistas | Mercado | Ordenar por pistas: generado. El resto: redactado y aprobado | 3 |
| Administrativo | Orden alfabético y archivo, clasificar con criterios | Mercado | Generado | 3 |
| Verbal | Palabra intrusa y comprensión de textos | Mercado | Redactado y aprobado | 3 |

Cada tipo cumple la skill `aptiq-generator`: taxonomía antes que código, solucionador que confirma una sola respuesta, distractores desde errores típicos, explicación desde la regla, 1.000 preguntas por tipo y nivel en `pnpm test`, muestras en `docs/muestras/` y auditoría de `revisor-contenido`.

## 4. Dificultad

1. **Corregir la pista de distractores** en `build.ts`: la correcta a veces es la más cercana a las demás.
2. **Calibrar los niveles:** el nivel 5 debe equivaler a lo más difícil de los cuestionarios oficiales analizados (Auxiliar y, cuando se analicen, Madrid y Mossos).
3. **Calibrar los tiempos:** el ritmo oficial de Guardia Civil es de unos 41 segundos por pregunta. El `expectedSeconds` de cada tipo y nivel debe dejar el simulacro en ese ritmo.

## 5. Formato de examen real

| Mejora | Detalle |
| --- | --- |
| Cuadernillo por bloques | Preguntas agrupadas por tipo, cada bloque con su instrucción breve, como en los cuestionarios oficiales |
| Enunciado compartido | Una tabla, lámina o texto para varias preguntas seguidas (imprescindible para tablas y memoria) |
| Letras A, B, C y D | Como la hoja de respuestas oficial |
| Hoja de respuestas | Vista final tipo plantilla óptica para repasar antes de entregar |
| Lectura de instrucciones | Dentro del tiempo total cuando las bases lo digan (Guardia Civil, base 6.1.2.a) |
| Simulacro en papel | PDF imprimible y corrección después en la app |
| Simulacros de más cuerpos | Solo con perfil citado (Madrid y Mossos, si se confirman) |

## 6. Funciones

| Función | Detalle |
| --- | --- |
| Test a medida | Elegir tipo, nivel, número de preguntas y tiempo |
| Estadísticas por tipo | Precisión, tiempo medio y evolución |
| Tiempo por pregunta | En el resultado del simulacro |
| Contrarreloj | Bloques cortos a ritmo de examen |
| Diagnóstico inicial | Test corto que coloca el nivel de cada tipo |
| Detector de trampas | El error que más repites, sacado de los distractores (propio de Aptiq) |
| Nota estimada | Nota prevista frente al mínimo oficial (12 de 30 en Guardia Civil); sin mínimo con fuente, «Pendiente de confirmar» |
| Plan hasta el examen | Reparto diario según la fecha |
| Sesión de 5 minutos | Acceso rápido desde Inicio |

## 7. Orden propuesto

| Fase | Contenido |
| --- | --- |
| A · Calidad | Pista de distractores, calibrado de niveles y tiempos |
| B · Tipos oficiales | Tablas y gráficos con enunciado compartido, ecuaciones, ortografía y antónimos |
| C · Formato de examen | Cuadernillo por bloques, letras A–D, hoja de respuestas, tiempo de lectura |
| D · Tipos de mercado I | Matrices, dominós, figura diferente, plegado, atención, más series y problemas |
| E · Funciones | Test a medida, estadísticas, tiempo por pregunta, contrarreloj, diagnóstico, detector de trampas, nota estimada |
| F · Tipos de mercado II | Naipes, dados, relojes, memoria, mecánico, orientación, lógico, administrativo, cubos 3D, puzles |
| G · Papel y cuerpos | Simulacro en PDF y perfiles nuevos con fuente oficial |

## Pendiente del propietario

- Aprobar los verbales que esperan en el panel (sinónimos y analogías) para que lleguen a los usuarios.
- Descargar desde un navegador el cuestionario psicotécnico de la Policía Municipal de Madrid 2025 y el modelo de Mossos 46/21–46/23 para contar sus tipos (sin copiar ninguna pregunta).
- Escribir a la Jefatura de Enseñanza de la Guardia Civil para pedir los tipos de ejercicio (propuesto en la fase 3).
