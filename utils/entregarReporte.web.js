export async function entregarReporte({ bytes, nombre }) {
  const archivo = new Blob([bytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(archivo);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombre;
  enlace.hidden = true;
  try {
    document.body.appendChild(enlace);
    enlace.click();
  } finally {
    enlace.remove();
    // El navegador necesita conservar la URL mientras inicia la descarga.
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  return 'Se solicitó la descarga de ' + nombre + '. Revisa las descargas del navegador.';
}