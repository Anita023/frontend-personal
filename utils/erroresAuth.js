export function mensajeError(error) {
  const respuesta = error.response;
  if (!respuesta) {
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      return 'El servicio está tardando en activarse. Intenta de nuevo en unos momentos.';
    }
    if (error.isAxiosError) return 'No se pudo conectar. Revisa tu conexión e intenta nuevamente.';
    return 'No se pudo completar la operación. Intenta nuevamente.';
  }

  const mensajes = {
    400: 'Revisa los datos ingresados.',
    401: 'Las credenciales son incorrectas o la sesión venció.',
    403: 'Debes verificar tu correo para continuar.',
    409: 'Ya existe un registro o la cuenta ya fue verificada.',
    429: 'Superaste el límite de intentos. Espera antes de volver a intentar.',
  };
  const alternativo = mensajes[respuesta.status];
  if (!alternativo) return 'El servicio no está disponible en este momento. Intenta nuevamente.';
  const detalle = respuesta.data?.detalles?.[0]?.mensaje;
  const titulo = respuesta.data?.error;
  return [typeof titulo === 'string' ? titulo : alternativo, typeof detalle === 'string' ? detalle : '']
    .filter(Boolean).join(' ');
}