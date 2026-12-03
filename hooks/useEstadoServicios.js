import { useState } from 'react';
import { clientes } from '../services/clientes';

export function useEstadoServicios() {
  const [cargando, setCargando] = useState(false);
  const [resultados, setResultados] = useState({});

  async function comprobar() {
    setCargando(true);
    setResultados({});
    // Cada servicio puede fallar de forma independiente.
    const estados = await Promise.all(Object.entries(clientes).map(async ([clave, cliente]) => {
      try {
        const { data } = await cliente.get('/', { requiereSesion: false });
        const mensaje = data?.mensaje;
        return [clave, typeof mensaje === 'string'
          ? { mensaje }
          : { error: 'El servicio devolvió una respuesta inesperada.' }];
      } catch (error) {
        return [clave, { error: error.code === 'ECONNABORTED'
          ? 'El servicio tardó demasiado en responder.'
          : 'No se pudo conectar con el servicio.' }];
      }
    }));
    setResultados(Object.fromEntries(estados));
    setCargando(false);
  }

  return { cargando, resultados, comprobar };
}
