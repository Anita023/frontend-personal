import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { Text, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colores } from '../../constants/colores';
import { modulosGestion } from '../../constants/modulosGestion';

const pestanas = [
  { nombre: 'menu', titulo: 'Inicio', icono: 'home-outline' },
  ...Object.values(modulosGestion).map(({ ruta, titulo, icono }) => ({
    nombre: ruta.slice(1),
    titulo,
    icono,
  })),
  { nombre: 'reportes', titulo: 'Reportes', icono: 'document-text-outline' },
];

export default function LayoutPestanas() {
  const { width, fontScale } = useWindowDimensions();
  const { bottom } = useSafeAreaInsets();
  const compacta = width < 600;
  const fontSize = width < 360 ? 10 : 11;
  const lineHeight = fontSize + 3;

  return (
    <Tabs
      initialRouteName="menu"
      backBehavior="initialRoute"
      screenOptions={{
        headerShown: false,
        tabBarLabelPosition: 'below-icon',
        tabBarActiveTintColor: colores.principal,
        tabBarInactiveTintColor: colores.texto,
        tabBarActiveBackgroundColor: colores.azulClaro,
        tabBarStyle: {
          backgroundColor: colores.blanco,
          borderTopColor: colores.borde,
          height: bottom + 36 + Math.ceil(lineHeight * fontScale * 2),
        },
      }}
    >
      {pestanas.map(({ nombre, titulo, icono }) => (
        <Tabs.Screen
          key={nombre}
          name={nombre}
          options={{
            title: titulo,
            tabBarAccessibilityLabel: titulo,
            tabBarIcon: ({ color }) => <Ionicons name={icono} size={22} color={color} />,
            tabBarLabel: ({ color }) => (
              <Text style={{ color, fontSize, lineHeight, textAlign: 'center' }}>
                {compacta ? titulo.replace(' ', '\n') : titulo}
              </Text>
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
