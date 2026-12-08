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
  const Layout = cargarLayout('../app/(tabs)/_layout.js', {
    'expo-router': { Tabs },
    '@expo/vector-icons': { Ionicons: 'Ionicons' },
    'react-native': { Text: 'Text', useWindowDimensions: () => ({ width: 320, fontScale: 1 }) },
    'react-native-safe-area-context': { useSafeAreaInsets: () => ({ bottom: 24 }) },
    '../../constants/colores': { colores: {} },
    '../../constants/modulosGestion': { modulosGestion },
  });
  const { type, props } = Layout();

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
