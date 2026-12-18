import mobileAds, {
  AdEventType,
  AdsConsent,
  RewardedAd,
  RewardedAdEventType,
  TestIds,
} from 'react-native-google-mobile-ads';
import { Platform } from 'react-native';

import type { ResultadoAnuncio } from './anuncios';

// Bloque de anuncios de la cuenta de AdMob del propietario; en desarrollo, el de prueba de Google.
const BLOQUE =
  (Platform.OS === 'ios'
    ? process.env.EXPO_PUBLIC_ADMOB_REWARDED_IOS
    : process.env.EXPO_PUBLIC_ADMOB_REWARDED_ANDROID) ?? (__DEV__ ? TestIds.REWARDED : null);

/** Sin bloque configurado (versión de tienda sin cuenta de AdMob) no se ofrece ningún anuncio. */
export const hayBloque = BLOQUE !== null;

let iniciado: Promise<boolean> | null = null;

/** Consentimiento europeo (UMP de Google) y arranque del SDK, una vez por sesión de la app. */
function iniciar(): Promise<boolean> {
  iniciado ??= (async () => {
    const info = await AdsConsent.gatherConsent().catch(() => null);
    // shortcut: en desarrollo, sin mensaje de privacidad configurado en AdMob, se piden anuncios de prueba igualmente.
    if (!info?.canRequestAds && !__DEV__) {
      iniciado = null; // sin red o sin consentimiento ahora: se vuelve a intentar en el próximo toque
      return false;
    }
    await mobileAds().initialize();
    return true;
  })().catch(() => {
    iniciado = null;
    return false;
  });
  return iniciado;
}

const CARGA_MAX = 15_000;

/** Carga y enseña un anuncio con recompensa (ADS-01). Solo lo abre la persona con un botón. */
export async function verAnuncio(seguir: () => boolean): Promise<ResultadoAnuncio> {
  if (!BLOQUE || !(await iniciar())) return 'sin-anuncio';
  const anuncio = RewardedAd.createForAdRequest(BLOQUE);
  return new Promise((resolver) => {
    let premio = false;
    // Si Google no contesta, no se deja el botón en «Cargando anuncio» para siempre.
    const limite = setTimeout(() => fin('sin-anuncio'), CARGA_MAX);
    const quitar = [
      anuncio.addAdEventListener(RewardedAdEventType.LOADED, () => {
        clearTimeout(limite);
        // La persona ya se fue a otra pantalla (p. ej. un simulacro): ese anuncio no se enseña.
        if (!seguir()) return fin('sin-anuncio');
        anuncio.show().catch(() => fin('sin-anuncio'));
      }),
      anuncio.addAdEventListener(RewardedAdEventType.EARNED_REWARD, () => {
        premio = true;
      }),
      anuncio.addAdEventListener(AdEventType.CLOSED, () => fin(premio ? 'premio' : 'sin-premio')),
      anuncio.addAdEventListener(AdEventType.ERROR, () => fin('sin-anuncio')),
    ];
    function fin(r: ResultadoAnuncio) {
      clearTimeout(limite);
      quitar.forEach((q) => q());
      resolver(r);
    }
    anuncio.load();
  });
}

/** El formulario de Google para cambiar el consentimiento de los anuncios (obligatorio en la UE). */
export async function privacidadAnuncios(): Promise<void> {
  await iniciar();
  await AdsConsent.showPrivacyOptionsForm();
}
