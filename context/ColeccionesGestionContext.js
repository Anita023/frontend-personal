import { useFocusEffect } from 'expo-router';
import { createContext, useCallback, useContext, useEffect, useState, useSyncExternalStore } from 'react';
import { observarCambiosGestion, solicitarGestion } from '../services/gestion';
import { crearColeccionesGestion } from '../utils/coleccionesGestion';
import { useAuth } from './AuthContext';

const ColeccionesGestionContext = createContext(null);

export function ColeccionesGestionProvider({ children }) {
  const { invalidarSesion } = useAuth();
  const [colecciones] = useState(() => crearColeccionesGestion(async (recurso) => {
    try {
      return await solicitarGestion('GET', recurso);
    } catch (error) {
      if (error.response?.status === 401) await invalidarSesion();
      throw error;
    }
  }));

  useEffect(() => observarCambiosGestion((recurso, metodo) => {
    colecciones.invalidar(recurso);
    if (recurso === 'usuarios' && metodo === 'DELETE') {
      colecciones.invalidar('telefonos');
      colecciones.invalidar('perfiles-sociales');
    }
    if (recurso === 'redes-sociales' && metodo !== 'POST') colecciones.invalidar('perfiles-sociales');
  }), [colecciones]);

  return <ColeccionesGestionContext.Provider value={colecciones}>{children}</ColeccionesGestionContext.Provider>;
}

export function useColeccionesGestion(recursos, activo = true) {
  const almacen = useContext(ColeccionesGestionContext);
  const datos = useSyncExternalStore(almacen.suscribir, almacen.leer);
  const actualizar = useCallback((forzar = false) =>
    Promise.all(recursos.map((recurso) => almacen.cargar(recurso, forzar))), [almacen, recursos]);
  useFocusEffect(useCallback(() => {
    if (!activo) return;
    actualizar();
    return almacen.suscribir(() => {
      const estado = almacen.leer();
      recursos.forEach((recurso) => {
        if (!estado[recurso]) almacen.cargar(recurso);
      });
    });
  }, [activo, actualizar, almacen, recursos]));
  return { datos, actualizar, cargar: almacen.cargar };
}
