import { useMemo } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { colores } from '../constants/colores';
import { modulosGestion } from '../constants/modulosGestion';
import { claveRegistro } from '../services/gestion';
import { contarPerfilesPorRed, filtrarCatalogo, iconoRed, resumenTelefonos } from '../utils/catalogosGestion';
import { BotonPrincipal } from './BotonPrincipal';
import { CampoFormulario } from './CampoFormulario';
import { EstadoPanel, IndicadorPanel, TarjetaPanel, estilosPanel } from './PanelGestion';
import { SelectorGestion } from './SelectorGestion';

const todos = { valor: '', etiqueta: 'Todos' };
const estados = [todos, { valor: 'activo', etiqueta: 'Activo' }, { valor: 'inactivo', etiqueta: 'Inactivo' }];
const resumen = [
  ['total', 'Teléfonos totales', 'call-outline'],
  ['activos', 'Activos', 'checkmark-circle-outline'],
  ['inactivos', 'Inactivos', 'pause-circle-outline'],
];
const camposBusqueda = {
  telefonos: 'Buscar por persona o número',
  'redes-sociales': 'Buscar por nombre de la red',
  'perfiles-sociales': 'Buscar por persona',
};

export function ListadoGestion({ recurso, recursos, colecciones, opciones, describir, ocupado, abrir, crear,
  actualizar, reintentar, abrirEnlace, filtros, cambiarFiltro }) {
  const { width } = useWindowDimensions();
  const compacto = width < 700;
  const modulo = modulosGestion[recurso];
  const estado = colecciones[recurso];
  const registros = estado?.lista;
  const personaPorId = useMemo(() => new Map(opciones.usuarios.map(({ valor, etiqueta }) => [String(valor), etiqueta])), [opciones.usuarios]);
  const listaPerfiles = colecciones['perfiles-sociales']?.lista;
  const porRed = useMemo(() => contarPerfilesPorRed(listaPerfiles), [listaPerfiles]);
  const visibles = registros && filtrarCatalogo(recurso, registros, filtros, personaPorId);
  const fallidas = recursos.filter((clave) => colecciones[clave]?.error);
  const cargando = recursos.some((clave) => !colecciones[clave] || colecciones[clave].cargando);
  const requierePersonas = recurso !== 'redes-sociales';
  const requiereRedes = recurso === 'perfiles-sociales';
  const listo = !!registros && (!requierePersonas || opciones.usuarios.length > 0) &&
    (!requiereRedes || opciones['redes-sociales'].length > 0);
  const sinPersonas = requierePersonas && colecciones.usuarios?.lista?.length === 0;
  const sinRedes = requiereRedes && colecciones['redes-sociales']?.lista?.length === 0;
  const totales = recurso === 'telefonos' ? resumenTelefonos(registros) : null;

  return (
    <>
      {totales && <View style={compacto ? estilos.resumen : estilosPanel.cuadrilla}>
        {resumen.map(([clave, titulo, icono]) => (
          <TarjetaPanel key={clave} style={compacto ? estilos.total : estilosPanel.columna}>
            <IndicadorPanel titulo={titulo} icono={icono} cantidad={totales[clave]} error={estado?.error} compacto={compacto} />
          </TarjetaPanel>
        ))}
      </View>}
      <TarjetaPanel>
        <CampoFormulario etiqueta={camposBusqueda[recurso]} value={filtros.busqueda}
          onChangeText={(valor) => cambiarFiltro('busqueda', valor)} />
        {recurso === 'telefonos' && <View style={estilosPanel.cuadrilla}>
          <View style={estilos.filtro}>
            <SelectorGestion etiqueta="Tipo" opciones={[todos, ...opciones.tipos]} valor={filtros.tipo}
              cambiar={(valor) => cambiarFiltro('tipo', valor)} />
          </View>
          <View style={estilos.filtro}>
            <SelectorGestion etiqueta="Estado" opciones={estados} valor={filtros.estado}
              cambiar={(valor) => cambiarFiltro('estado', valor)} />
          </View>
        </View>}
        {requiereRedes && <SelectorGestion etiqueta="Red social" opciones={[{ ...todos, etiqueta: 'Todas las redes' }, ...opciones['redes-sociales']]}
          valor={filtros.red} cambiar={(valor) => cambiarFiltro('red', valor)} bloqueado={!colecciones['redes-sociales']?.lista} />}
        <View style={estilosPanel.fila}>
          <BotonPrincipal titulo={'Crear ' + modulo.singular} icono="add-outline" alPresionar={crear} deshabilitado={ocupado || !listo} />
          <BotonPrincipal titulo="Actualizar listado" icono="refresh-outline" alPresionar={actualizar}
            deshabilitado={ocupado || cargando} />
        </View>
        {sinPersonas && <Text style={estilosPanel.texto}>Registra una persona para poder agregarle datos de contacto.</Text>}
        {sinRedes && <Text style={estilosPanel.texto}>Agrega una red al catálogo para poder crear perfiles.</Text>}
      </TarjetaPanel>
      <EstadoPanel cargando={cargando} error={fallidas.length ? 'No se pudieron consultar los datos de ' +
        fallidas.map((clave) => modulosGestion[clave].titulo.toLowerCase()).join(', ') + '.' : ''}
        reintentar={() => reintentar(fallidas)} />
      {visibles?.length === 0 && <TarjetaPanel>
        <Text style={estilosPanel.texto}>{registros.length ? 'No hay registros que coincidan con la búsqueda o los filtros.'
          : 'Todavía no hay registros.'}</Text>
      </TarjetaPanel>}
      {visibles?.map((registro) => {
        const { titulo, persona, red } = describir(registro);
        const esTelefono = recurso === 'telefonos';
        const esRed = recurso === 'redes-sociales';
        const perfiles = porRed?.get(String(registro.id)) ?? 0;
        return (
          <TarjetaPanel key={claveRegistro(recurso, registro)} titulo={titulo}
            icono={esTelefono ? modulo.icono : iconoRed(esRed ? titulo : red)}>
            {!!persona && <Text style={estilosPanel.texto}>{persona}</Text>}
            {esTelefono && <View style={estilosPanel.fila}>
              <Text style={estilos.etiqueta}>{registro.tipo}</Text>
              <Text style={[estilos.etiqueta, registro.activo && estilos.activo]}>{registro.activo ? 'Activo' : 'Inactivo'}</Text>
            </View>}
            {esRed && <Text style={estilosPanel.texto}>{porRed ? `${perfiles} ${perfiles === 1 ? 'perfil asociado' : 'perfiles asociados'}`
              : colecciones['perfiles-sociales']?.error ? 'Cantidad de perfiles no disponible' : 'Consultando perfiles asociados…'}</Text>}
            {requiereRedes && <Text selectable style={estilosPanel.texto}>{registro.urlPerfil}</Text>}
            <View style={estilosPanel.fila}>
              <BotonPrincipal titulo="Consultar" icono="eye-outline" alPresionar={() => abrir(registro)} deshabilitado={ocupado} />
              {requiereRedes && abrirEnlace(registro.urlPerfil)}
            </View>
          </TarjetaPanel>
        );
      })}
    </>
  );
}

const estilos = StyleSheet.create({
  resumen: { flexDirection: 'row', gap: 8 },
  total: { flex: 1, minWidth: 0, padding: 8 },
  filtro: { flexGrow: 1, flexBasis: 160, minWidth: 0, maxWidth: '100%' },
  etiqueta: { backgroundColor: colores.fondo, color: colores.principal, paddingVertical: 6, paddingHorizontal: 10, borderRadius: 10 },
  activo: { backgroundColor: colores.azulClaro, fontWeight: '700' },
});
