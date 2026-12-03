import { Text, View, StyleSheet } from 'react-native';
import { colores } from '../constants/colores';

export function DetalleGestion({ recurso, registro, campos, opciones }) {
  return (
    <View style={estilos.grupo}>
      {campos.map(({ clave, etiqueta, selector }) => {
        const valor = registro[clave];
        const opcion = opciones[selector]?.find((item) => String(item.valor) === String(valor));
        const texto = clave === 'activo' ? (valor ? 'Activo' : 'Inactivo') : opcion?.etiqueta || valor;
        return <Text key={clave} selectable style={estilos.texto}><Text style={estilos.fuerte}>{etiqueta} · </Text>{texto ?? 'Sin información'}</Text>;
      })}
      {recurso === 'usuarios' && (
        <>
          <Text style={estilos.texto}><Text style={estilos.fuerte}>Edad · </Text>{registro.edad ?? 'Sin información'}</Text>
          <Text accessibilityRole="header" style={estilos.fuerte}>Teléfonos asociados</Text>
          {registro.telefonos?.length ? registro.telefonos.map((tel) => (
            <Text key={tel.id} selectable style={estilos.texto}>{tel.numero} · {tel.tipo} · {tel.activo ? 'Activo' : 'Inactivo'}</Text>
          )) : <Text style={estilos.texto}>Sin teléfonos asociados.</Text>}
          <Text accessibilityRole="header" style={estilos.fuerte}>Perfiles asociados</Text>
          {registro.perfiles?.length ? registro.perfiles.map((perfil) => (
            <Text key={perfil.redSocialId} selectable style={estilos.texto}>{perfil.red} · {perfil.urlPerfil}</Text>
          )) : <Text style={estilos.texto}>Sin perfiles asociados.</Text>}
        </>
      )}
    </View>
  );
}
const estilos = StyleSheet.create({
  grupo: { gap: 10 },
  texto: { color: colores.texto, fontSize: 15 },
  fuerte: { color: colores.principal, fontWeight: '700' },
});