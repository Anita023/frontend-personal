import { useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { colores } from '../constants/colores';
import { textoComparable } from '../utils/gestion';
import { BotonPrincipal } from './BotonPrincipal';
import { CampoFormulario } from './CampoFormulario';

export function SelectorGestion({ etiqueta, opciones, valor, cambiar, bloqueado }) {
  const [abierto, setAbierto] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const actual = opciones.find((opcion) => String(opcion.valor) === String(valor));
  const filtradas = opciones.filter((opcion) => textoComparable(opcion.etiqueta).includes(textoComparable(busqueda.trim())));
  const seleccion = actual?.etiqueta || (valor ? 'Registro #' + valor : 'Seleccionar');

  return (
    <View style={estilos.grupo}>
      <Text style={estilos.etiqueta}>{etiqueta}</Text>
      {bloqueado ? <Text style={estilos.opcion}>{seleccion}</Text> : (
        <BotonPrincipal titulo={seleccion} icono="chevron-down-outline" alPresionar={() => {
          setBusqueda('');
          setAbierto(true);
        }} />
      )}
      {abierto && (
        <Modal transparent animationType="fade" visible onRequestClose={() => setAbierto(false)}>
          <View style={estilos.fondo}>
            <View style={estilos.ventana} accessibilityViewIsModal>
              <CampoFormulario etiqueta={'Buscar: ' + etiqueta.toLowerCase()} value={busqueda} onChangeText={setBusqueda} />
              <FlatList data={filtradas} keyboardShouldPersistTaps="handled" keyExtractor={(item) => String(item.valor)}
                ListEmptyComponent={<Text style={estilos.opcion}>No hay opciones disponibles.</Text>}
                renderItem={({ item }) => (
                  <Pressable accessibilityRole="button" accessibilityState={{ selected: item === actual }}
                    onPress={() => { cambiar(item.valor); setAbierto(false); }}>
                    <Text style={[estilos.opcion, item === actual && estilos.seleccion]}>{item.etiqueta}</Text>
                  </Pressable>
                )} />
              <BotonPrincipal titulo="Cancelar" alPresionar={() => setAbierto(false)} />
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
}
const estilos = StyleSheet.create({
  grupo: { gap: 6 },
  etiqueta: { fontWeight: '700', color: colores.principal, fontSize: 15 },
  fondo: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#102C5270', padding: 20 },
  ventana: { width: '100%', maxWidth: 460, maxHeight: '78%', padding: 20, gap: 12, borderRadius: 18, backgroundColor: colores.blanco },
  opcion: { padding: 12, color: colores.principal, fontSize: 16 },
  seleccion: { backgroundColor: colores.azulClaro, borderRadius: 10, fontWeight: '700' },
});