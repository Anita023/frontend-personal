import { Link } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { PantallaPersonal } from '../components/PantallaPersonal';
import { useAuth } from '../context/AuthContext';
import { colores } from '../constants/colores';

export default function Privacidad() {
  const { cuenta } = useAuth();

  return (
    <PantallaPersonal titulo="Aviso de privacidad" icono="shield-checkmark-outline"
      identificacion="Gestión de personal · Proyecto académico"
      descripcion="Cómo usa los datos esta aplicación.">
      <View style={estilos.contenido}>
        <Text style={estilos.titulo}>Cuenta y verificación</Text>
        <Text style={estilos.texto}>
          Usamos el nombre y el correo para crear la cuenta y comprobar el acceso.
          El servicio de autenticación guarda un hash de la contraseña de Gestión de personal.
          EmailJS recibe el nombre, el correo y el código necesario para entregar los mensajes de verificación.
        </Text>
        <Text style={estilos.titulo}>Acceso con Google o Facebook</Text>
        <Text style={estilos.texto}>
          Si eliges el acceso social, autorizas el inicio de sesión en el sitio del proveedor.
          Gestión de personal usa el identificador, nombre y correo que el proveedor devuelve para identificar
          o vincular la cuenta. La aplicación no recibe la contraseña de Google ni la de Facebook.
        </Text>
        <Text style={estilos.titulo}>Sesión, registros y reportes</Text>
        <Text style={estilos.texto}>
          El token de sesión se conserva en la pestaña del navegador o en el almacenamiento seguro de Android.
          Al cerrar sesión se elimina del cliente. Las personas autorizadas pueden consultar los datos de gestión
          y generar reportes PDF con registros de personas, teléfonos y perfiles sociales.
        </Text>
        <Text style={estilos.titulo}>Servicios utilizados</Text>
        <Text style={estilos.texto}>
          Vercel aloja la interfaz web, Render ejecuta las API y Supabase aloja la base PostgreSQL.
          El registro de actividad de la API incluye fecha, método, plantilla de ruta, estado HTTP y duración.
        </Text>
        <Text style={estilos.texto}>
          Usa datos ficticios en las demostraciones académicas y evita compartir reportes con datos personales.
        </Text>
        <Link href={cuenta ? '/menu' : '/'} style={estilos.enlace}>Volver a Gestión de personal</Link>
      </View>
    </PantallaPersonal>
  );
}

const estilos = StyleSheet.create({
  contenido: { backgroundColor: colores.blanco, padding: 20, borderRadius: 18, gap: 10 },
  titulo: { color: colores.principal, fontWeight: '700' },
  texto: { color: colores.texto, lineHeight: 21 },
  enlace: { color: colores.principal, fontWeight: '700', textDecorationLine: 'underline' },
});
