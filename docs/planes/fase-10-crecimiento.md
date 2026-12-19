# Fase 10 · Crecimiento y monetización · Plan

**Rama:** `fase-10-crecimiento` (sale de `fase-9-experiencia` cuando se fusione el PR #19).
**Estado:** decisiones 1–4 tomadas por el propietario el 2026-11-26 (todas las propuestas). El propietario autoriza empezar ya, con la fase 9 abierta: la beta se publica cuando estén todas las funciones (2026-11-26). Recoge lo que pediste el 2026-11-26: invitaciones con una recompensa más pequeña, anuncios con recompensa, compartir resultado, pedir reseñas y ofertas de Premium.
**Cuándo:** después de la beta. La beta sale con lo que hay; esta fase va con la versión de lanzamiento o justo después. `docs/plan-fases.md` acaba en la fase 9: al aprobar este plan se añade la fase 10.
**Skills:** `aptiq-design-system` (manda), `aptiq-exam-profile` no aplica, `supabase-postgres-best-practices` (tabla de invitaciones y RLS), `animate-expo` para las recompensas.

## Requisitos nuevos (se añaden a `docs/requisitos.md` al aprobar)

| ID | Requisito | Prioridad |
| --- | --- | --- |
| CRE-01 | Compartir el resultado de un simulacro como imagen (nota, sello APTO, marca) | Importante |
| CRE-02 | Pedir la reseña en la tienda después de un logro, con el aviso oficial de Google y Apple | Importante |
| CRE-03 | Invitar con un código propio; recompensa pequeña cuando el invitado empieza a usar la app | Importante |
| PAY-04 | Oferta de pase según el mes del examen (aplazado a una fase posterior, decisión del propietario del 2026-12-18) | Deseable |
| PAY-05 | Aviso antes de que acabe la prueba gratuita, con lo conseguido | Deseable |
| ADS-01 | Anuncio con recompensa, voluntario, solo en el plan gratuito, como mucho uno por hora | Importante |

## Tareas

### F1 · Compartir el resultado (CRE-01)
- Botón «Compartir» en Resultado que crea una imagen vertical: nota grande, sello APTO si llega, «Guardia Civil» y el logotipo. Se comparte con el menú del sistema (WhatsApp, Telegram, Instagram…).
- Nada personal en la imagen: ni correo ni nombre.
- Necesita una librería para convertir la vista en imagen (`react-native-view-shot`, ver «Dependencias»).

### F2 · Pedir la reseña (CRE-02)
- Tras un logro (objetivo de hoy, hito o APTO), como mucho una vez cada 60 días y nunca en la primera semana.
- Usa el aviso oficial (`expo-store-review`): Google y Apple deciden si lo enseñan; la app no puede saber si se valoró.

### F3 · Invitaciones (CRE-03)
- Cada persona con cuenta tiene un código propio (`APTIQ-7KQ2`) en Cuenta, con «Compartir invitación».
- El invitado lo escribe en el onboarding o en Cuenta.
- La recompensa llega cuando el invitado termina el test de nivel y su primera Sesión de hoy (frena las cuentas falsas).
- **Recompensa (decidido):** **1 día de Premium para cada uno**, con un tope de 7 días al año por persona.
- Técnica: tabla `invitaciones` en Supabase con RLS; una función en el servidor comprueba las condiciones y da el Premium de regalo con la API de RevenueCat (la clave secreta solo en el servidor). Prueba de que un código no se usa dos veces ni consigo mismo.
- Bases de la promoción en los términos (abogado).

### F4 · Anuncios con recompensa (ADS-01)
- Solo en el plan gratuito y siempre voluntarios: un botón «Ver un anuncio» con lo que ganas.
- **Como mucho uno cada hora** (lo pediste). Con un anuncio eliges:
  - **una Sesión de hoy extra** (12 preguntas), o
  - **ver tus estadísticas Premium una vez** (nivel por aptitud e historial completo) hasta que salgas de Historial (decidido).
- **Nunca** durante un simulacro, una práctica o una explicación, ni banners ni anuncios a pantalla completa por sorpresa.
- Si no hay anuncio disponible o no hay conexión: «Ahora no hay anuncios. Prueba más tarde» y no se pierde nada.
- Premium deja de ver la opción («sin anuncios» se añade a sus ventajas).
- **Tope al día (decidido):** **3 recompensas al día**, además de un anuncio por hora como máximo.
- Lo que arrastra (por eso va en esta fase y no antes):
  - librería de AdMob (`react-native-google-mobile-ads`) y recompilar;
  - aviso de consentimiento europeo para anuncios (el de Google, UMP), con «no personalizados» igual de fácil que aceptar;
  - en iPhone, el permiso de seguimiento (ATT);
  - cambiar en Play «Contiene anuncios» a «Sí» y la sección de seguridad de los datos; rehacer `docs/tiendas/privacidad.md` y la política de privacidad;
  - cuenta de AdMob (la crea el propietario; en desarrollo, anuncios de prueba de Google).
- Recompensa verificada en el servidor (verificación de AdMob) si el abuso lo pide; para empezar, se fía del aviso del SDK.

### F5 · Ofertas de Premium (PAY-04, PAY-05)

> 2026-12-18: PAY-04 se retiró de Inicio el 2026-12-17 y se aplaza a una fase posterior; PAY-05 sigue en la fase.
- Con mes de examen: tarjeta en Inicio «Quedan N meses para tu examen» con el pase que mejor encaja (3 o 6 meses).
- Prueba gratuita: notificación local el día 6 con lo conseguido en la semana («5 sesiones, nivel 2,4 → 2,8»). Solo si el usuario aceptó notificaciones.
- Los precios siguen en RevenueCat; no se inventa ningún descuento.

### F6 · Cierre
- Pruebas: motor de límites (recompensas por anuncio y tope), invitaciones (RLS y función), componentes.
- `revisor-interfaz`, accesibilidad (los anuncios deben poder cerrarse con el lector de pantalla), capturas y revisión legal.

## Dependencias nuevas (se anotan en `docs/decisiones.md`)

| Librería | Para qué |
| --- | --- |
| `react-native-google-mobile-ads` | Anuncios con recompensa (AdMob) y consentimiento UMP |
| `react-native-view-shot` | Imagen del resultado para compartir |
| `expo-store-review` | Aviso oficial para valorar la app |

## Orden propuesto

F1 y F2 (rápidas, sin cuentas nuevas) → F3 (invitaciones) → F5 (ofertas) → F4 (anuncios, cuando esté la cuenta de AdMob y lo haya visto el abogado).

## Decisiones (tomadas el 2026-11-26)

1. Invitaciones: 1 día de Premium para cada uno, tope 7 días al año.
2. Anuncios: uno por hora como máximo y 3 recompensas al día.
3. Estadísticas por anuncio: hasta salir de Historial.
4. Orden: compartir y reseñas → invitaciones → ofertas → anuncios.

## Fuera de alcance

- Banners e intersticiales.
- Códigos para academias (se plantea más adelante).
- Enlace de invitación que rellena el código solo al instalar (primero, código a mano).
