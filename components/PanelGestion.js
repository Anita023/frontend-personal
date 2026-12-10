import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { colores } from '../constants/colores';
import { BotonPrincipal } from './BotonPrincipal';

export function TarjetaPanel({ titulo, icono, children, style }) {
  return (
    <View style={[estilos.tarjeta, style]}>
      {!!titulo && (
        <View style={estilos.fila}>
          {icono && <IconoPanel icono={icono} />}
          <Text accessibilityRole="header" style={estilos.titulo}>{titulo}</Text>
        </View>
      )}
      {children}
    </View>
  );
}

export function IconoPanel({ icono }) {
  return <View style={estilos.icono}><Ionicons name={icono} size={21} color={colores.principal} /></View>;
}

export function IndicadorPanel({ titulo, icono, cantidad, error, compacto = false }) {
  return (
    <View style={[estilos.fila, estilos.indicador, compacto && estilos.indicadorCompacto]}>
      <IconoPanel icono={icono} />
      <View style={[estilos.datos, compacto && estilos.datosCompactos]}>
        <Text style={estilos.texto}>{titulo}</Text>
        {cantidad != null ? <Text style={[estilos.cantidad, compacto && estilos.cantidadCompacta]}>{cantidad}</Text>
          : error ? <Text style={estilos.error}>No disponible</Text>
          : <ActivityIndicator color={colores.principal} accessibilityLabel={'Cargando ' + titulo.toLowerCase()} style={estilos.cargando} />}
      </View>
    </View>
  );
}

export function EstadoPanel({ error, cargando, mensaje = 'Consultando registros…', reintentar }) {
  if (!error && !cargando) return null;
  return (
    <TarjetaPanel>
      {cargando && <View style={estilos.fila}>
        <ActivityIndicator color={colores.principal} />
        <Text accessibilityLiveRegion="polite" style={estilos.texto}>{mensaje}</Text>
      </View>}
      {!!error && <Text accessibilityRole="alert" style={estilos.error}>{error}</Text>}
      {!!error && reintentar && <BotonPrincipal titulo="Reintentar" icono="refresh-outline"
        alPresionar={reintentar} deshabilitado={cargando} />}
    </TarjetaPanel>
  );
}

export const estilosPanel = StyleSheet.create({
  cuadrilla: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  columna: { flexBasis: 220, flexGrow: 1, minWidth: 0 },
  fila: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 },
  titulo: { color: colores.principal, fontWeight: '800', fontSize: 19, flexShrink: 1 },
  texto: { color: colores.texto, lineHeight: 22 },
});

const estilos = StyleSheet.create({
  tarjeta: { backgroundColor: colores.blanco, borderColor: colores.borde, borderWidth: 1, borderRadius: 18, padding: 16, gap: 12 },
  icono: { backgroundColor: colores.azulClaro, borderRadius: 12, padding: 10, alignSelf: 'flex-start' },
  fila: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  indicador: { alignItems: 'flex-start' },
  indicadorCompacto: { flexDirection: 'column', gap: 8 },
  datos: { gap: 4, flex: 1 },
  datosCompactos: { flex: 0, alignSelf: 'stretch' },
  titulo: estilosPanel.titulo,
  texto: estilosPanel.texto,
  cantidad: { color: colores.principal, fontSize: 30, fontWeight: '800' },
  cantidadCompacta: { fontSize: 24 },
  cargando: { alignSelf: 'flex-start' },
  error: { color: colores.error, lineHeight: 22 },
});
