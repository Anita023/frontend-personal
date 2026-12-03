import { clientes } from './clientes';

const cliente = clientes.autenticacion;
// Render puede necesitar tiempo para arrancar tras un periodo sin actividad.
const timeout = 65000;

async function enviar(ruta, datos) {
  const { data } = await cliente.post('/api/auth/' + ruta, datos, {
    requiereSesion: false,
    timeout,
  });
  return data;
}

export const registrar = (datos) => enviar('registro', datos);
export const verificar = (datos) => enviar('verificar', datos);
export const reenviar = (correo) => enviar('reenviar-verificacion', { correo });
export const acceder = (datos) => enviar('login', datos);

export async function consultarPerfil(token, signal) {
  const { data } = await cliente.get('/api/auth/perfil', {
    headers: { Authorization: 'Bearer ' + token },
    requiereSesion: false,
    timeout,
    signal,
  });
  if (!data?.verificada || typeof data.nombre !== 'string' || !data.nombre.trim()) {
    throw new Error('Perfil inválido');
  }
  return data;
}