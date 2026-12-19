# Muestras · Series numéricas (`NUM.SERIE`, versión 6)

Encontrar el número que continúa una serie que sigue una regla.

Generadas automáticamente para revisión humana. Para cada pregunta, comprueba:
- que solo hay una respuesta defendible;
- que la explicación es correcta y clara;
- que cada error descrito es plausible;
- que la dificultad crece con el nivel.

**Truco de examen del tipo:** Calcula primero las diferencias entre términos seguidos. Si son iguales, es una suma constante; si crecen deprisa, prueba con multiplicaciones; si saltan arriba y abajo, mira las posiciones pares e impares por separado.

### 1. Nivel 1 · semilla `muestra-1-1`

> ¿Qué número continúa la serie? 53, 60, 67, 74, 81, ?

- **A)** 88 ✔ correcta
- **B)** 87 — Calculas mal la diferencia: + 6 en lugar de + 7.
- **C)** 86 — Calculas mal la diferencia: + 5 en lugar de + 7.
- **D)** 85 — Calculas mal la diferencia: + 4 en lugar de + 7.

1. **Observa:** Entre cada término y el siguiente hay siempre la misma diferencia: + 7.
2. **Regla:** Cada número es el anterior + 7.
3. **Aplica:** 81 + 7 = 88

- [ ] Revisada · Comentarios:

### 2. Nivel 1 · semilla `muestra-1-2`

> ¿Qué número continúa la serie? 47, 51, 55, 59, 63, ?

- **A)** 66 — Calculas mal la diferencia: + 3 en lugar de + 4.
- **B)** 64 — Calculas mal la diferencia: + 1 en lugar de + 4.
- **C)** 65 — Calculas mal la diferencia: + 2 en lugar de + 4.
- **D)** 67 ✔ correcta

1. **Observa:** Entre cada término y el siguiente hay siempre la misma diferencia: + 4.
2. **Regla:** Cada número es el anterior + 4.
3. **Aplica:** 63 + 4 = 67

- [ ] Revisada · Comentarios:

### 3. Nivel 1 · semilla `muestra-1-3`

> ¿Qué número continúa la serie? 14, 23, 32, 41, 50, ?

- **A)** 59 ✔ correcta
- **B)** 58 — Calculas mal la diferencia: + 8 en lugar de + 9.
- **C)** 68 — Aplicas el paso + 9 dos veces seguidas.
- **D)** 60 — Calculas mal la diferencia: + 10 en lugar de + 9.

1. **Observa:** Entre cada término y el siguiente hay siempre la misma diferencia: + 9.
2. **Regla:** Cada número es el anterior + 9.
3. **Aplica:** 50 + 9 = 59

- [ ] Revisada · Comentarios:

### 4. Nivel 1 · semilla `muestra-1-4`

> ¿Qué número continúa la serie? 3, 8, 13, 18, 23, ?

- **A)** 33 — Aplicas el paso + 5 dos veces seguidas.
- **B)** 30 — Calculas mal la diferencia: + 7 en lugar de + 5.
- **C)** 29 — Calculas mal la diferencia: + 6 en lugar de + 5.
- **D)** 28 ✔ correcta

1. **Observa:** Entre cada término y el siguiente hay siempre la misma diferencia: + 5.
2. **Regla:** Cada número es el anterior + 5.
3. **Aplica:** 23 + 5 = 28

- [ ] Revisada · Comentarios:

### 5. Nivel 2 · semilla `muestra-2-1`

> ¿Qué número continúa la serie? 1, 2, 4, 8, 16, ?

- **A)** 24 — Sumas la última diferencia (8) en vez de multiplicar: la diferencia no es constante.
- **B)** 48 — Multiplicas por 3 en lugar de por 2.
- **C)** 32 ✔ correcta
- **D)** 31 — Error de cálculo: una unidad de menos.

1. **Observa:** Cada término es 2 veces el anterior: 8 × 2 = 16.
2. **Regla:** Cada número es el anterior × 2.
3. **Aplica:** 16 × 2 = 32

- [ ] Revisada · Comentarios:

### 6. Nivel 2 · semilla `muestra-2-2`

> ¿Qué número continúa la serie? 191, 169, 147, 125, 103, ?

- **A)** 81 ✔ correcta
- **B)** 80 — Calculas mal la diferencia: − 23 en lugar de − 22.
- **C)** 59 — Aplicas el paso − 22 dos veces seguidas.
- **D)** 79 — Calculas mal la diferencia: − 24 en lugar de − 22.

1. **Observa:** Entre cada término y el siguiente hay siempre la misma diferencia: − 22.
2. **Regla:** Cada número es el anterior − 22.
3. **Aplica:** 103 − 22 = 81

- [ ] Revisada · Comentarios:

### 7. Nivel 2 · semilla `muestra-2-3`

> ¿Qué número continúa la serie? 131, 116, 101, 86, 71, ?

- **A)** 57 — Calculas mal la diferencia: − 14 en lugar de − 15.
- **B)** 56 ✔ correcta
- **C)** 55 — Calculas mal la diferencia: − 16 en lugar de − 15.
- **D)** 41 — Aplicas el paso − 15 dos veces seguidas.

1. **Observa:** Entre cada término y el siguiente hay siempre la misma diferencia: − 15.
2. **Regla:** Cada número es el anterior − 15.
3. **Aplica:** 71 − 15 = 56

- [ ] Revisada · Comentarios:

### 8. Nivel 2 · semilla `muestra-2-4`

> ¿Qué número continúa la serie? 5, 15, 45, 135, 405, ?

- **A)** 1214 — Error de cálculo: una unidad de menos.
- **B)** 675 — Sumas la última diferencia (270) en vez de multiplicar: la diferencia no es constante.
- **C)** 1215 ✔ correcta
- **D)** 810 — Multiplicas por 2 en lugar de por 3.

1. **Observa:** Cada término es 3 veces el anterior: 135 × 3 = 405.
2. **Regla:** Cada número es el anterior × 3.
3. **Aplica:** 405 × 3 = 1215

- [ ] Revisada · Comentarios:

### 9. Nivel 3 · semilla `muestra-3-1`

> ¿Qué número continúa la serie? 17, 19, 24, 32, 43, 57, ?

- **A)** 71 — Repites la última diferencia (14) sin aumentarla.
- **B)** 59 — Solo ves la primera diferencia (2) y la vuelves a sumar.
- **C)** 60 — Sumas la nueva diferencia (17) al penúltimo número en lugar de al último.
- **D)** 74 ✔ correcta

1. **Observa:** Las diferencias son 2, 5, 8, 11, 14: aumentan 3 cada vez.
2. **Regla:** Se suma una cantidad que crece 3 en cada paso.
3. **Aplica:** La siguiente diferencia es 14 + 3 = 17; 57 + 17 = 74

- [ ] Revisada · Comentarios:

### 10. Nivel 3 · semilla `muestra-3-2`

> ¿Qué número continúa la serie? 49, 50, 54, 61, 71, ?

- **A)** 81 — Repites la última diferencia (10) sin aumentarla.
- **B)** 72 — Solo ves la primera diferencia (1) y la vuelves a sumar.
- **C)** 74 — Sumas la nueva diferencia (13) al penúltimo número en lugar de al último.
- **D)** 84 ✔ correcta

1. **Observa:** Las diferencias son 1, 4, 7, 10: aumentan 3 cada vez.
2. **Regla:** Se suma una cantidad que crece 3 en cada paso.
3. **Aplica:** La siguiente diferencia es 10 + 3 = 13; 71 + 13 = 84

- [ ] Revisada · Comentarios:

### 11. Nivel 3 · semilla `muestra-3-3`

> ¿Qué número continúa la serie? 15, 20, 30, 45, 65, 90, ?

- **A)** 95 — Solo ves la primera diferencia (5) y la vuelves a sumar.
- **B)** 120 ✔ correcta
- **C)** 140 — Duplicas la última diferencia (50).
- **D)** 115 — Repites la última diferencia (25) sin aumentarla.

1. **Observa:** Las diferencias son 5, 10, 15, 20, 25: aumentan 5 cada vez.
2. **Regla:** Se suma una cantidad que crece 5 en cada paso.
3. **Aplica:** La siguiente diferencia es 25 + 5 = 30; 90 + 30 = 120

- [ ] Revisada · Comentarios:

### 12. Nivel 3 · semilla `muestra-3-4`

> ¿Qué número continúa la serie? 29, 33, 42, 56, 75, ?

- **A)** 94 — Repites la última diferencia (19) sin aumentarla.
- **B)** 99 ✔ correcta
- **C)** 113 — Duplicas la última diferencia (38).
- **D)** 128 — Das un paso de más: calculas el número que va después.

1. **Observa:** Las diferencias son 4, 9, 14, 19: aumentan 5 cada vez.
2. **Regla:** Se suma una cantidad que crece 5 en cada paso.
3. **Aplica:** La siguiente diferencia es 19 + 5 = 24; 75 + 24 = 99

- [ ] Revisada · Comentarios:

### 13. Nivel 4 · semilla `muestra-4-1`

> ¿Qué número continúa la serie? 15, 30, 21, 28, 27, 26, 33, ?

- **A)** 40 — Tratas todo como una sola serie y repites la última diferencia.
- **B)** 22 — Aplicas el paso de la serie par (− 2) dos veces.
- **C)** 39 — Continúas la serie de las posiciones impares (33 + 6) cuando toca la de las pares.
- **D)** 24 ✔ correcta

1. **Observa:** Los términos en posición impar (15, 21, 27, 33) y en posición par (30, 28, 26) siguen reglas distintas.
2. **Regla:** Hay dos series intercaladas: la de las posiciones impares suma 6; la de las pares va − 2.
3. **Aplica:** Toca la serie de las posiciones pares: 26 − 2 = 24

- [ ] Revisada · Comentarios:

### 14. Nivel 4 · semilla `muestra-4-2`

> ¿Qué número continúa la serie? 7, 16, 48, 57, 171, 180, ?

- **A)** 720 — Multiplicas por 4 en lugar de por 3.
- **B)** 1620 — Multiplicas por 3 dos veces.
- **C)** 549 — Aplicas las dos operaciones en el mismo paso.
- **D)** 540 ✔ correcta

1. **Observa:** Los pasos se alternan: 7 + 9 = 16, 16 × 3 = 48, y así sucesivamente.
2. **Regla:** Se alternan dos operaciones: primero + 9, después × 3.
3. **Aplica:** El último paso fue + 9, así que ahora toca × 3: 180 × 3 = 540

- [ ] Revisada · Comentarios:

### 15. Nivel 4 · semilla `muestra-4-3`

> ¿Qué número continúa la serie? 20, 21, 63, 64, 192, 193, ?

- **A)** 194 — Aplicas otra vez + 1; no ves que las operaciones se alternan.
- **B)** 580 — Aplicas las dos operaciones en el mismo paso.
- **C)** 579 ✔ correcta
- **D)** 1737 — Multiplicas por 3 dos veces.

1. **Observa:** Los pasos se alternan: 20 + 1 = 21, 21 × 3 = 63, y así sucesivamente.
2. **Regla:** Se alternan dos operaciones: primero + 1, después × 3.
3. **Aplica:** El último paso fue + 1, así que ahora toca × 3: 193 × 3 = 579

- [ ] Revisada · Comentarios:

### 16. Nivel 4 · semilla `muestra-4-4`

> ¿Qué número continúa la serie? 15, 21, 63, 69, 207, 213, ?

- **A)** 639 ✔ correcta
- **B)** 638 — Error de cálculo: una unidad de menos.
- **C)** 216 — Sumas 3 en lugar de multiplicar por 3.
- **D)** 219 — Aplicas otra vez + 6; no ves que las operaciones se alternan.

1. **Observa:** Los pasos se alternan: 15 + 6 = 21, 21 × 3 = 63, y así sucesivamente.
2. **Regla:** Se alternan dos operaciones: primero + 6, después × 3.
3. **Aplica:** El último paso fue + 6, así que ahora toca × 3: 213 × 3 = 639

- [ ] Revisada · Comentarios:

### 17. Nivel 5 · semilla `muestra-5-1`

> ¿Qué número continúa la serie? 19, 22, 27, 36, 51, 74, 107, ?

- **A)** 152 ✔ correcta
- **B)** 162 — Error de cálculo: una decena de más.
- **C)** 164 — Sumas el aumento 12 dos veces.
- **D)** 153 — Error de cálculo: una unidad de más.

1. **Observa:** Las diferencias son 3, 5, 9, 15, 23, 33, y las diferencias entre ellas, 2, 4, 6, 8, 10: también crecen, 2 cada vez.
2. **Regla:** La diferencia aumenta cada vez 2 más que la vez anterior.
3. **Aplica:** Aumento siguiente: 10 + 2 = 12; diferencia: 33 + 12 = 45; 107 + 45 = 152

- [ ] Revisada · Comentarios:

### 18. Nivel 5 · semilla `muestra-5-2`

> ¿Qué número continúa la serie? 8, 2, 12, 8, 16, 32, 20, 128, 24, ?

- **A)** 2048 — Multiplicas por 4 dos veces.
- **B)** 28 — Continúas la serie de las posiciones impares (24 + 4) cuando toca la de las pares.
- **C)** 224 — Sumas la última diferencia de la serie par (96) en vez de multiplicar.
- **D)** 512 ✔ correcta

1. **Observa:** Los términos en posición impar (8, 12, 16, 20, 24) y en posición par (2, 8, 32, 128) siguen reglas distintas.
2. **Regla:** Hay dos series intercaladas: la de las posiciones impares suma 4; la de las pares va × 4.
3. **Aplica:** Toca la serie de las posiciones pares: 128 × 4 = 512

- [ ] Revisada · Comentarios:

### 19. Nivel 5 · semilla `muestra-5-3`

> ¿Qué número continúa la serie? 8, 4, 13, 12, 18, 36, 23, 108, 28, ?

- **A)** 324 ✔ correcta
- **B)** 325 — Error de cálculo: una unidad de más.
- **C)** 972 — Multiplicas por 3 dos veces.
- **D)** 432 — Multiplicas por 4 en lugar de por 3.

1. **Observa:** Los términos en posición impar (8, 13, 18, 23, 28) y en posición par (4, 12, 36, 108) siguen reglas distintas.
2. **Regla:** Hay dos series intercaladas: la de las posiciones impares suma 5; la de las pares va × 3.
3. **Aplica:** Toca la serie de las posiciones pares: 108 × 3 = 324

- [ ] Revisada · Comentarios:

### 20. Nivel 5 · semilla `muestra-5-4`

> ¿Qué número continúa la serie? 19, 7, 23, 14, 27, 28, 31, 56, 35, ?

- **A)** 112 ✔ correcta
- **B)** 84 — Sumas la última diferencia de la serie par (28) en vez de multiplicar.
- **C)** 39 — Continúas la serie de las posiciones impares (35 + 4) cuando toca la de las pares.
- **D)** 58 — Sumas 2 en lugar de multiplicar por 2.

1. **Observa:** Los términos en posición impar (19, 23, 27, 31, 35) y en posición par (7, 14, 28, 56) siguen reglas distintas.
2. **Regla:** Hay dos series intercaladas: la de las posiciones impares suma 4; la de las pares va × 2.
3. **Aplica:** Toca la serie de las posiciones pares: 56 × 2 = 112

- [ ] Revisada · Comentarios:
