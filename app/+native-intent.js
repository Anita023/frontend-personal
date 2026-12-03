import { retornoAndroid } from '../constants/retornoOAuth';

export function redirectSystemPath({ path, initial }) {
  // WebBrowser recibe el enlace original. Expo Router evita abrir una segunda pantalla.
  if (path === retornoAndroid || path.startsWith(retornoAndroid + '?')) return initial ? '/' : null;
  return path;
}