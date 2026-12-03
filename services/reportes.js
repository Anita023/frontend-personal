import { clientes } from './clientes';

export async function obtenerReportePersonas(signal) {
  // El cliente agrega el JWT actual. No se incluye en la URL ni en el archivo.
  const respuesta = await clientes.reportes.get('/api/reportes/personas', {
    headers: { Accept: 'application/pdf' },
    responseType: 'arraybuffer',
    timeout: 90000,
    signal,
  });
  return prepararReporte(respuesta.data, respuesta.headers['content-disposition']);
}

export function prepararReporte(datos, disposicion, fecha = new Date()) {
  const bytes = new Uint8Array(datos);
  // PDFKit inicia el documento con %PDF-. Evita guardar páginas de error como PDF.
  const firma = [37, 80, 68, 70, 45];
  if (!firma.every((valor, indice) => bytes[indice] === valor)) {
    throw new Error('La respuesta del servicio no contiene un PDF válido.');
  }

  const nombreServidor = /(?:^|;)\s*filename="?((?:reporte_personas_)\d{4}-\d{2}-\d{2}\.pdf)"?(?=;|\s*$)/i.exec(disposicion ?? '')?.[1];
  const partes = new Intl.DateTimeFormat('en', {
    timeZone: 'America/Bogota', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(fecha);
  const valor = (tipo) => partes.find((parte) => parte.type === tipo).value;
  // En web CORS puede ocultar Content-Disposition. Usa la misma zona horaria del backend.
  const nombre = nombreServidor ?? ('reporte_personas_' + valor('year') + '-' + valor('month') + '-' + valor('day') + '.pdf');
  return { bytes, nombre };
}

export function mensajeErrorReporte(error) {
  const estado = error.response?.status;
  if (estado === 502) return 'Reportes no pudo consultar los datos de gestión. Intenta nuevamente en unos momentos.';
  if (estado === 503) return 'El servicio de gestión no está disponible o está tardando en activarse. Intenta nuevamente.';
  if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
    return 'El reporte tardó demasiado en generarse. Intenta nuevamente.';
  }
  if (error.isAxiosError && !estado) return 'No se pudo conectar con el servicio de reportes. Revisa tu conexión.';
  if (!error.isAxiosError) return error.message || 'No se pudo preparar el archivo PDF.';
  return 'El servicio de reportes no pudo generar el PDF.';
}