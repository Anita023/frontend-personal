import * as WebBrowser from 'expo-web-browser';

export function destinoOAuth() {
  if (!globalThis.window?.isSecureContext) throw new Error('El acceso web requiere un origen seguro.');
  return window.location.origin + '/oauth-retorno';
}

export async function abrirOAuth(inicio, destino) {
  const resultado = await WebBrowser.openAuthSessionAsync(inicio, destino);
  return resultado.type === 'success' ? resultado.url : null;
}