import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const require = createRequire(import.meta.url);
const { transformSync } = require('@babel/core');

function cargarLayout(ruta, dependencias) {
  const source = readFileSync(new URL(ruta, import.meta.url), 'utf8');
  const { code } = transformSync(source, {
    babelrc: false,
    configFile: false,
    plugins: [
      [require('@babel/plugin-transform-react-jsx'), { runtime: 'automatic' }],
      require('@babel/plugin-transform-modules-commonjs'),
    ],
  });

  const jsx = (type, props) => ({ type, props });
  const exports = {};
  runInNewContext(code, {
    exports,
    require(name) {
      if (name === 'react/jsx-runtime') return { jsx, jsxs: jsx };
      assert.ok(Object.hasOwn(dependencias, name), 'Importación inesperada: ' + name);
      return dependencias[name];
    },
  });
  return exports.default;
}

test('Stack habilita las rutas públicas de autenticación y retira el grupo al cerrar sesión', () => {
  const Stack = { Screen: Symbol(), Protected: Symbol() };
  let sesion = { cuenta: null, cargandoSesion: true };
  const Layout = cargarLayout('../app/_layout.js', {
    'expo-router': { Stack },
    'react-native': { View: 'View', Text: 'Text', ActivityIndicator: 'ActivityIndicator' },
    '../constants/colores': { colores: {} },
    '../context/AuthContext': { useAuth: () => sesion },
  });
  const Navegacion = Layout().props.children.type;

  function pantallasActivas() {
    return Array.from(Navegacion().props.children)
      .flatMap(({ type, props }) => type === Stack.Protected
        ? (props.guard ? [].concat(props.children) : [])
        : [{ props }])
      .map(({ props }) => props.name);
  }

  assert.equal(Navegacion().type, 'View');
  sesion = { cuenta: null, cargandoSesion: false };
  const publicas = ['index', 'registro', 'verificar', 'oauth-retorno', 'privacidad'];
  assert.ok(publicas.every((nombre) => pantallasActivas().includes(nombre)));
  assert.ok(!pantallasActivas().includes('(tabs)'));

  sesion = { cuenta: { nombre: 'Ana' }, cargandoSesion: false };
  assert.ok(pantallasActivas().includes('(tabs)'));
  assert.ok(!pantallasActivas().includes('index'));

  sesion = { cuenta: null, cargandoSesion: false };
  assert.ok(publicas.every((nombre) => pantallasActivas().includes(nombre)));
  assert.ok(!pantallasActivas().includes('(tabs)'));
});

test('Tabs registra los seis destinos y conserva las etiquetas completas en ancho reducido', async () => {
  const { modulosGestion } = await import('../constants/modulosGestion.js');
  const Tabs = { Screen: Symbol() };
  const ColeccionesGestionProvider = Symbol();
  const Layout = cargarLayout('../app/(tabs)/_layout.js', {
    'expo-router': { Tabs },
    '@expo/vector-icons': { Ionicons: 'Ionicons' },
    'react-native': { Text: 'Text', useWindowDimensions: () => ({ width: 320, fontScale: 1 }) },
    'react-native-safe-area-context': { useSafeAreaInsets: () => ({ bottom: 24 }) },
    '../../constants/colores': { colores: {} },
    '../../constants/modulosGestion': { modulosGestion },
    '../../context/ColeccionesGestionContext': { ColeccionesGestionProvider },
  });
  const layout = Layout();
  assert.equal(layout.type, ColeccionesGestionProvider);
  const { type, props } = layout.props.children;

  assert.equal(type, Tabs);
  assert.equal(props.initialRouteName, 'menu');
  assert.equal(props.backBehavior, 'initialRoute');
  const destinos = [
    ['menu', 'Inicio'],
    ['personas', 'Personas'],
    ['telefonos', 'Teléfonos'],
    ['redes-sociales', 'Redes sociales'],
    ['perfiles-sociales', 'Perfiles sociales'],
    ['reportes', 'Reportes'],
  ];
  assert.deepEqual(Array.from(props.children, ({ props }) => [props.name, props.options.title]), destinos);
  for (const { props: { name, options } } of props.children) {
    assert.doesNotThrow(() => readFileSync(new URL('../app/(tabs)/' + name + '.js', import.meta.url)));
    assert.equal(options.tabBarAccessibilityLabel, options.title);
    assert.equal(options.tabBarIcon({ color: '' }).type, 'Ionicons');
    assert.equal(options.tabBarLabel({ color: '' }).props.children, options.title.replace(' ', '\n'));
  }
});

test('el panel saluda a la cuenta, enlaza los accesos rápidos y deja sin cifra una consulta fallida', async () => {
  const { modulosGestion } = await import('../constants/modulosGestion.js');
  const { colores } = await import('../constants/colores.js');
  const { coleccionesGestion, cantidadColeccion } = await import('../utils/coleccionesGestion.js');
  const accesos = [];
  let confirmando = false;
  let indice = 0;
  let salidas = 0;
  const Menu = cargarLayout('../app/(tabs)/menu.js', {
    '@expo/vector-icons': { Ionicons: 'Ionicons' },
    'expo-router': { useRouter: () => ({ navigate: (ruta) => accesos.push(ruta) }), useFocusEffect() {} },
    react: { useCallback: (callback) => callback, useRef: (current) => ({ current }), useState: (valor) => indice++ === 0
      ? [confirmando, (nuevo) => { confirmando = nuevo; }] : [valor, () => {}] },
    'react-native': { Pressable: 'Pressable', Text: 'Text', View: 'View', ScrollView: 'ScrollView', Modal: 'Modal',
      ActivityIndicator: 'ActivityIndicator', useWindowDimensions: () => ({ width: 320 }), StyleSheet: { create: (estilos) => estilos } },
    'react-native-safe-area-context': { SafeAreaView: 'SafeAreaView' },
    '../../components/BotonPrincipal': { BotonPrincipal: 'BotonPrincipal' },
    '../../components/PanelGestion': { EstadoPanel: 'EstadoPanel' },
    '../../constants/colores': { colores },
    '../../constants/modulosGestion': { modulosGestion },
    '../../context/AuthContext': { useAuth: () => ({ cuenta: { nombre: 'Ana' }, cerrarSesion: async () => { salidas++; } }) },
    '../../context/ColeccionesGestionContext': { useColeccionesGestion: () => ({ datos: {
      usuarios: { lista: [{ id: 1 }] }, telefonos: { error: new Error() }, 'redes-sociales': { lista: [] },
    } }) },
    '../../utils/coleccionesGestion': { coleccionesGestion, cantidadColeccion },
  });

  function nodos(nodo) {
    if (Array.isArray(nodo)) return Array.from(nodo).flatMap(nodos);
    if (!nodo?.props) return [];
    return [nodo, ...nodos(nodo.props.children)];
  }
  function renderizar() {
    indice = 0;
    return nodos(Menu());
  }
  const elementos = renderizar();
  assert.ok(elementos.some(({ props }) => props.children === 'Gestión de Personal'));
  assert.ok(elementos.some(({ props }) => Array.isArray(props.children) && props.children.join('') === 'Hola, Ana'));
  const cifras = elementos.map(({ props }) => props.accessibilityLabel).filter((etiqueta) => etiqueta?.includes(', '));
  assert.deepEqual(cifras, ['Personas, 1', 'Teléfonos, No disponible', 'Redes sociales, 0', 'Perfiles sociales, Cargando']);
  const controles = elementos.filter(({ type, props }) => type === 'Pressable' && props.accessibilityRole === 'link');
  assert.equal(controles.length, 7);
  const estilosControl = ({ props }, pressed = false) => Object.assign({}, ...props.style({ pressed }));
  for (const tarjeta of controles.slice(0, 4)) {
    assert.equal(estilosControl(tarjeta).backgroundColor, colores.blanco);
    assert.equal(estilosControl(tarjeta).borderWidth, 1);
    assert.equal(estilosControl(tarjeta).flexBasis, 0);
    assert.equal(estilosControl(tarjeta, true).backgroundColor, colores.blanco);
  }
  assert.equal(estilosControl(controles[4]).backgroundColor, colores.principal);
  assert.equal(estilosControl(controles[4]).alignSelf, 'stretch');
  for (const secundario of controles.slice(5)) {
    assert.equal(estilosControl(secundario).backgroundColor, colores.blanco);
    assert.equal(estilosControl(secundario).alignSelf, 'stretch');
  }
  controles.forEach(({ props }) => props.onPress());
  assert.ok(accesos.some((href) => href.pathname === '/personas' && href.params.accion === 'registrar'));
  assert.ok(accesos.some((href) => href.pathname === '/personas' && href.params.accion === 'consultar'));
  assert.ok(accesos.includes('/reportes'));
  const cerrar = elementos.find(({ props }) => props.accessibilityLabel === 'Cerrar sesión');
  cerrar.props.onPress();
  assert.equal(salidas, 0);
  renderizar().find(({ type }) => type === 'Modal').props.onRequestClose();
  assert.ok(!renderizar().some(({ type }) => type === 'Modal'));
  cerrar.props.onPress();
  await renderizar().find(({ props }) => props.titulo === 'Cerrar sesión').props.alPresionar();
  assert.equal(salidas, 1);
});
