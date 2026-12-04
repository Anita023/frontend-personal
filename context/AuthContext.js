import { createContext, useContext, useCallback, useEffect, useState } from 'react';
import { acceder, consultarPerfil } from '../services/autenticacion';
import { borrarToken, guardarToken, leerToken } from '../utils/almacenamientoSesion';
import { mensajeError } from '../utils/erroresAuth';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [cuenta, setCuenta] = useState(null);
  const [correoPendiente, setCorreoPendiente] = useState('');
  const [cargandoSesion, setCargandoSesion] = useState(true);
  const [errorSesion, setErrorSesion] = useState('');
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    const control = new AbortController();

    async function restaurarSesion() {
      try {
        const token = await leerToken();
        if (!token || control.signal.aborted) return;
        const perfil = await consultarPerfil(token, control.signal);
        if (!control.signal.aborted) setCuenta(perfil);
      } catch (error) {
        if (control.signal.aborted) return;
        if ([401, 403].includes(error.response?.status)) {
          try {
            await borrarToken();
            if (!control.signal.aborted) setErrorSesion('Tu sesión ya no está disponible. Inicia sesión nuevamente.');
          } catch {
            if (!control.signal.aborted) setErrorSesion('No se pudo eliminar la sesión anterior.');
          }
        } else {
          setErrorSesion(mensajeError(error));
        }
      } finally {
        if (!control.signal.aborted) setCargandoSesion(false);
      }
    }

    restaurarSesion();
    return () => control.abort();
  }, [intento]);

  function reintentarSesion() {
    setErrorSesion('');
    setCargandoSesion(true);
    setIntento((valor) => valor + 1);
  }

  async function establecerSesion(token) {
    if (typeof token !== 'string' || !token.trim()) throw new Error('Sesión inválida');
    // La cuenta se habilita después de que /perfil confirma el JWT.
    const perfil = await consultarPerfil(token);
    await guardarToken(token);
    setCorreoPendiente('');
    setErrorSesion('');
    setCuenta(perfil);
  }

  async function iniciarSesion(datos) {
    const { token } = await acceder(datos);
    await establecerSesion(token);
  }

  async function cerrarSesion() {
    await borrarToken();
    setErrorSesion('');
    setCuenta(null);
  }

  const invalidarSesion = useCallback(async () => {
    try {
      await borrarToken();
      setErrorSesion('Tu sesión venció. Inicia sesión nuevamente.');
    } catch {
      setErrorSesion('Tu sesión ya no es válida y no se pudo borrar del dispositivo.');
    } finally {
      setCuenta(null);
    }
  }, []);

  return (
    <AuthContext.Provider value={{ cuenta, correoPendiente, setCorreoPendiente, cargandoSesion, errorSesion, iniciarSesion, establecerSesion, cerrarSesion, invalidarSesion, reintentarSesion }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
