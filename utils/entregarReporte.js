import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

export async function entregarReporte({ bytes, nombre }) {
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('Este dispositivo no tiene disponible la opción de compartir archivos.');
  }
  // La copia temporal conserva el nombre del reporte en el menú de Android.
  const archivo = new File(Paths.cache, nombre);
  try {
    await archivo.write(bytes);
    await Sharing.shareAsync(archivo.uri, { mimeType: 'application/pdf', dialogTitle: 'Guardar o compartir el reporte' });
  } catch {
    throw new Error('No se pudo preparar el reporte para compartirlo en Android.');
  }
  return 'El PDF está listo. Puedes guardarlo o compartirlo desde el menú de Android.';
}