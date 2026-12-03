import * as WebBrowser from 'expo-web-browser';
import Constants from 'expo-constants';
import { retornoAndroid } from '../constants/retornoOAuth';

export function destinoOAuth() {
  if (Constants.executionEnvironment === 'storeClient') {
    throw new Error('Usa una compilación de desarrollo de Android para iniciar sesión con redes sociales.');
  }
  return retornoAndroid;
}

export async function abrirOAuth(inicio, destino) {
  const resultado = await WebBrowser.openAuthSessionAsync(inicio, destino);
  return resultado.type === 'success' ? resultado.url : null;
}