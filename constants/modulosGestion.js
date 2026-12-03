export const tiposTelefono = ['Celular', 'Fijo', 'Trabajo', 'Otro'];

export const modulosGestion = {
  usuarios: {
    titulo: 'Personas', singular: 'persona', icono: 'people-outline', ruta: '/personas',
    campos: [
      { clave: 'nombre', etiqueta: 'Nombre', maxLength: 100 },
      { clave: 'apellido', etiqueta: 'Apellido', maxLength: 100 },
      { clave: 'fechaNacimiento', etiqueta: 'Fecha de nacimiento', placeholder: 'AAAA-MM-DD', maxLength: 10 },
      { clave: 'ciudad', etiqueta: 'Ciudad', maxLength: 100 },
    ],
  },
  telefonos: {
    titulo: 'Teléfonos', singular: 'teléfono', icono: 'call-outline', ruta: '/telefonos',
    campos: [
      { clave: 'usuarioId', etiqueta: 'Persona', selector: 'usuarios', fijo: true },
      { clave: 'numero', etiqueta: 'Número de teléfono', maxLength: 16, keyboardType: 'phone-pad' },
      { clave: 'tipo', etiqueta: 'Tipo', selector: 'tipos' },
      { clave: 'activo', etiqueta: 'Estado activo', interruptor: true },
    ],
  },
  'redes-sociales': {
    titulo: 'Redes sociales', singular: 'red social', icono: 'globe-outline', ruta: '/redes-sociales',
    campos: [{ clave: 'nombre', etiqueta: 'Nombre', maxLength: 60 }],
  },
  'perfiles-sociales': {
    titulo: 'Perfiles sociales', singular: 'perfil social', icono: 'person-circle-outline', ruta: '/perfiles-sociales',
    campos: [
      { clave: 'usuarioId', etiqueta: 'Persona', selector: 'usuarios', fijo: true },
      { clave: 'redSocialId', etiqueta: 'Red social', selector: 'redes-sociales', fijo: true },
      { clave: 'urlPerfil', etiqueta: 'URL del perfil', placeholder: 'https://', maxLength: 255, keyboardType: 'url', autoCapitalize: 'none' },
    ],
  },
};