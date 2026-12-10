import { StyleSheet, Switch, Text, View } from 'react-native';
import { colores } from '../constants/colores';
import { BotonPrincipal } from './BotonPrincipal';
import { CampoFormulario } from './CampoFormulario';
import { SelectorGestion } from './SelectorGestion';

export function CamposGestion({ campos, datos, opciones, cambiar, editar, ocupado }) {
  return (
    <View style={estilos.formulario}>
      {campos.map(({ clave, etiqueta, selector, fijo, interruptor, ...entrada }) => {
        if (selector) return (
          <SelectorGestion key={clave} etiqueta={etiqueta} opciones={opciones[selector]} valor={datos[clave]}
            bloqueado={ocupado || (editar && fijo)} cambiar={(valor) => cambiar(clave, valor)} />
        );
        if (interruptor) return (
          <View key={clave} style={estilos.fila}>
            <Text style={estilos.texto}>{datos[clave] ? 'Activo' : 'Inactivo'}</Text>
            <Switch accessibilityLabel={etiqueta} value={datos[clave] === true}
              disabled={ocupado} onValueChange={(valor) => cambiar(clave, valor)} />
          </View>
        );
        return <CampoFormulario key={clave} etiqueta={etiqueta} value={datos[clave] ?? ''}
          onChangeText={(valor) => cambiar(clave, valor)} editable={!ocupado} {...entrada} />;
      })}
    </View>
  );
}

export function FormularioGestion({ guardar, cancelar, ...props }) {
  return (
    <View style={estilos.formulario}>
      <CamposGestion {...props} />
      <BotonPrincipal titulo="Guardar" alPresionar={guardar} cargando={props.ocupado} />
      <BotonPrincipal titulo="Cancelar" alPresionar={cancelar} deshabilitado={props.ocupado} />
    </View>
  );
}
const estilos = StyleSheet.create({
  formulario: { gap: 14 },
  fila: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  texto: { color: colores.principal, fontWeight: '700' },
});
