import axios from 'axios';
import { urls } from '../constants/api';
import { leerToken } from '../utils/almacenamientoSesion';

function crearCliente(baseURL) {
  const cliente = axios.create({ baseURL, timeout: 20000, allowAbsoluteUrls: false });

  // Las consultas públicas pueden ejecutarse sin acceder a la sesión.
  cliente.interceptors.request.use(async (config) => {
    if (config.requiereSesion !== false) {
      const token = await leerToken();
      if (token) config.headers.set('Authorization', 'Bearer ' + token);
    }
    return config;
  });

  return cliente;
}

export const clientes = {
  autenticacion: crearCliente(urls.autenticacion),
  gestion: crearCliente(urls.gestion),
  reportes: crearCliente(urls.reportes),
};
