import * as Crypto from 'expo-crypto';
import { urls } from '../constants/api';
import { clientes } from './clientes';

const hexadecimal = /^[a-f0-9]{64}$/;

export async function crearIntento(plataforma) {
  const verificador = Array.from(await Crypto.getRandomBytesAsync(32), (byte) => byte.toString(16).padStart(2, '0')).join('');
  // El servidor vincula el hash al estado OAuth y al código que emite.
  const desafio = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, verificador);
  const inicio = new URL('/api/auth/google', urls.autenticacion);
  inicio.searchParams.set('plataforma', plataforma);
  inicio.searchParams.set('desafio', desafio);
  return { inicio: inicio.toString(), verificador };
}

export function leerRetorno(url, destino) {
  const recibido = new URL(url);
  const esperado = new URL(destino);
  if (recibido.protocol !== esperado.protocol || recibido.host !== esperado.host ||
    recibido.pathname !== esperado.pathname || recibido.username || recibido.password || recibido.hash) {
    throw new Error('La dirección de retorno no es válida.');
  }
  if (recibido.searchParams.has('error')) throw new Error('El acceso fue cancelado o rechazado por el proveedor.');
  const codigos = recibido.searchParams.getAll('code');
  if (codigos.length === 1 && hexadecimal.test(codigos[0]) &&
    !recibido.searchParams.has('solicitud') && !recibido.searchParams.has('requiereVerificacion')) {
    return { codigo: codigos[0] };
  }
  throw new Error('El proveedor no devolvió un resultado válido. Inicia el acceso nuevamente.');
}

export async function intercambiarOAuth(code, verificador) {
  const { data } = await clientes.autenticacion.post('/api/auth/oauth/token', { code, verificador }, {
    requiereSesion: false, timeout: 65000,
  });
  return data;
}

export function errorOAuth(error) {
  const estado = error.response?.status;
  if (estado === 400 || estado === 401) return 'El código de acceso venció, ya se usó o no es válido. Inicia el acceso nuevamente.';
  if (estado === 429) return 'Se alcanzó el límite de intentos. Espera antes de volver a intentar.';
  if (estado === 409) return 'No se pudo vincular la cuenta. Inicia el acceso nuevamente.';
  if (error.isAxiosError && !estado) return 'No se pudo conectar o el servicio tardó demasiado. Intenta nuevamente.';
  if (estado) return 'No se pudo completar el acceso con el proveedor.';
  return error.message || 'No se pudo completar el acceso.';
}
