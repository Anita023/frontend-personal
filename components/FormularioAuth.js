import { AccesoOAuth } from './AccesoOAuth';
import { Link, router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colores } from '../constants/colores';
import { useAuth } from '../context/AuthContext';
import { reenviar, registrar, verificar } from '../services/autenticacion';
import { mensajeError } from '../utils/erroresAuth';
import { validarFormulario } from '../utils/validacionAuth';
import { BotonPrincipal } from './BotonPrincipal';
import { CampoFormulario } from './CampoFormulario';
import { PantallaPersonal } from './PantallaPersonal';

const textos = {
  login: ['Iniciar sesión', 'Accede a Gestión de personal con tu cuenta.', 'shield-checkmark-outline'],
  registro: ['Crear cuenta', 'Crea una contraseña propia para Gestión de personal. Usa al menos ocho caracteres, con una mayúscula, una minúscula y un número.', 'person-add-outline'],
  verificacion: ['Verificar correo', 'Ingresa el código de seis dígitos que Gestión de personal envió a tu correo.', 'mail-outline'],
};

export function FormularioAuth({ modo }) {
  const params = useLocalSearchParams();
  const { iniciarSesion, errorSesion, reintentarSesion, correoPendiente, setCorreoPendiente } = useAuth();
  const [correo, setCorreo] = useState(modo === 'verificacion' || params.verificado === 'si' ? correoPendiente : '');
  const [nombre, setNombre] = useState('');
  const [password, setPassword] = useState('');
  const [confirmacion, setConfirmacion] = useState('');
  const [codigo, setCodigo] = useState('');
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState(params.verificado === 'si' ? 'Correo verificado. Ya puedes iniciar sesión.' : '');
  const [accion, setAccion] = useState('');
  const [requiereVerificacion, setRequiereVerificacion] = useState(false);
  const ocupado = useRef(false);
  const [oauthOcupado, setOAuthOcupado] = useState(false);
  const correoLimpio = correo.trim().toLowerCase();
  const esLogin = modo === 'login';
  const esRegistro = modo === 'registro';
  const esVerificacion = modo === 'verificacion';
  const [titulo, descripcion, icono] = textos[modo];

  async function enviar(tipo = modo) {
    if (ocupado.current || oauthOcupado) return;
    setError('');
    setAviso('');
    setRequiereVerificacion(false);
    const errorValidacion = validarFormulario(tipo, { nombre, correo: correoLimpio, password, confirmacion, codigo });
    if (errorValidacion) {
      setError(errorValidacion);
      return;
    }

    // El bloqueo por referencia se aplica incluso antes del siguiente render.
    ocupado.current = true;
    setAccion(tipo);
    try {
      if (tipo === 'login') {
        await iniciarSesion({ correo: correoLimpio, password });
      } else if (tipo === 'registro') {
        await registrar({ correo: correoLimpio, nombre: nombre.trim(), password });
        setCorreoPendiente(correoLimpio);
        router.replace('/verificar');
      } else if (tipo === 'verificacion') {
        await verificar({ correo: correoLimpio, codigo });
        setCorreoPendiente(correoLimpio);
        router.replace({ pathname: '/', params: { verificado: 'si' } });
      } else {
        const respuesta = await reenviar(correoLimpio);
        setCodigo('');
        setAviso(respuesta.mensaje);
      }
    } catch (fallo) {
      if (tipo === 'login' && fallo.response?.status === 403) setRequiereVerificacion(true);
      setError(mensajeError(fallo));
    } finally {
      ocupado.current = false;
      setAccion('');
    }
  }

  function pantalla(accesoSocial) {
    return (
    <PantallaPersonal titulo={titulo} descripcion={descripcion} icono={icono}
      identificacion={esLogin ? 'Gestión de personal' : 'Gestión de personal · Proyecto académico'}>
      <View style={[estilos.tarjeta, esLogin && estilos.acceso]}>
        {esRegistro && (
          <CampoFormulario etiqueta="Nombre completo" value={nombre} onChangeText={setNombre}
            autoComplete="name" editable={!accion} />
        )}
        <CampoFormulario etiqueta="Correo electrónico" value={correo} onChangeText={setCorreo}
          keyboardType="email-address" autoCapitalize="none" autoComplete="email" editable={!accion && !oauthOcupado} />
        {esVerificacion ? (
          <CampoFormulario etiqueta="Código de seis dígitos" value={codigo} maxLength={6}
            keyboardType="number-pad" autoComplete="one-time-code" editable={!accion}
            onChangeText={(texto) => setCodigo(texto.replace(/[^0-9]/g, ''))} />
        ) : (
          <CampoFormulario etiqueta="Contraseña" value={password} onChangeText={setPassword} esPassword
            autoCapitalize="none" autoComplete={esLogin ? 'current-password' : 'new-password'} editable={!accion && !oauthOcupado}
            onSubmitEditing={esLogin ? () => enviar() : undefined} />
        )}
        {esRegistro && (
          <CampoFormulario etiqueta="Confirmar contraseña" value={confirmacion} onChangeText={setConfirmacion}
            esPassword autoCapitalize="none" autoComplete="new-password" editable={!accion} />
        )}
        {!!(error || (esLogin && errorSesion)) && (
          <Text accessibilityRole="alert" style={estilos.error}>{error || errorSesion}</Text>
        )}
        {!!aviso && <Text accessibilityLiveRegion="polite" style={estilos.aviso}>{aviso}</Text>}
        {!!accion && (
          <Text accessibilityLiveRegion="polite" style={estilos.ayuda}>
            Si el servicio está inactivo, la respuesta puede tardar hasta un minuto por solicitud.
          </Text>
        )}
        <BotonPrincipal titulo={esVerificacion ? 'Verificar código' : titulo} icono={esLogin ? 'log-in-outline' : undefined}
          alPresionar={() => enviar()} cargando={accion === modo} deshabilitado={!!accion || oauthOcupado} />
        {esVerificacion && (
          <BotonPrincipal titulo="Reenviar código" alPresionar={() => enviar('reenviar')}
            cargando={accion === 'reenviar'} deshabilitado={!!accion || oauthOcupado} />
        )}
        {accesoSocial}
        {!accion && !oauthOcupado && (
          <View style={estilos.enlaces}>
            {esLogin ? (
              <>
                <Link href="/registro" style={estilos.enlace}>Crear una cuenta</Link>
                <Link href="/verificar" onPress={() => setCorreoPendiente(correoLimpio)} style={estilos.enlace}>
                  {requiereVerificacion ? 'Verificar mi correo para continuar' : 'Ya tengo un código'}
                </Link>
                {!!errorSesion && <Text accessibilityRole="button" onPress={reintentarSesion} style={estilos.enlace}>Reintentar sesión guardada</Text>}
              </>
            ) : <Link href="/" style={estilos.enlace}>Volver al inicio de sesión</Link>}
          </View>
        )}
      </View>
      <Link href="/privacidad" style={[estilos.enlace, esLogin && estilos.privacidad]}>Aviso de privacidad</Link>
    </PantallaPersonal>
    );
  }

  if (!esLogin) return pantalla();
  return <AccesoOAuth bloqueado={!!accion} cambiarBloqueo={setOAuthOcupado}>{pantalla}</AccesoOAuth>;
}

const estilos = StyleSheet.create({
  tarjeta: { padding: 20, backgroundColor: colores.blanco, borderRadius: 18, gap: 14, borderWidth: 1, borderColor: colores.borde },
  acceso: { padding: 22, gap: 18, borderRadius: 22 },
  enlaces: { gap: 12, alignItems: 'center' },
  enlace: { color: colores.principal, fontWeight: '700', textDecorationLine: 'underline', padding: 4 },
  privacidad: { alignSelf: 'center', fontWeight: '500' },
  ayuda: { color: colores.texto, lineHeight: 20 },
  error: { color: colores.error, lineHeight: 20 },
  aviso: { color: colores.exito, lineHeight: 20 },
});
