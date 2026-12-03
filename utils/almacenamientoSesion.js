import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const clave = 'personal_token';

// En web la sesión dura lo que dure la pestaña e incluye las recargas.
export async function leerToken() {
  if (Platform.OS === 'web') return globalThis.window?.sessionStorage.getItem(clave) ?? null;
  return SecureStore.getItemAsync(clave);
}

export async function guardarToken(token) {
  if (Platform.OS === 'web') {
    globalThis.window.sessionStorage.setItem(clave, token);
    return;
  }
  await SecureStore.setItemAsync(clave, token);
}

export async function borrarToken() {
  if (Platform.OS === 'web') {
    globalThis.window.sessionStorage.removeItem(clave);
    return;
  }
  await SecureStore.deleteItemAsync(clave);
}
