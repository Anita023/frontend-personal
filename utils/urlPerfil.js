export function urlPerfilValida(valor) {
  if (typeof valor !== 'string' || !/^https?:\/\/[^/\\?#\s][^\\\s]*$/i.test(valor)) return null;
  const normalizada = valor.replace(/^https?:/i, (protocolo) => protocolo.toLowerCase());
  const autoridad = normalizada.split(/[/?#]/)[2]?.split('@').pop();
  const destino = /^(\[[0-9a-f:.]+\]|[^:\[\]<>]+)(?::(\d+))?$/i.exec(autoridad ?? '');
  if (!destino || (destino[2] && Number(destino[2]) > 65535)) return null;
  try {
    const url = new URL(normalizada);
    return url.hostname && ['http:', 'https:'].includes(url.protocol.toLowerCase()) ? url.toString() : null;
  } catch {
    return null;
  }
}
