# Gestión de personal · Frontend

Aplicación académica para web y Android que permite registrar personas, administrar sus teléfonos y perfiles sociales, y obtener reportes PDF. El acceso requiere una cuenta verificada. El frontend presenta la interfaz y delega autenticación, persistencia y generación de reportes a tres microservicios.

[Aplicación web en Vercel](https://frontend-personal-gamma.vercel.app/) · [Repositorio del frontend](https://github.com/Anita023/frontend-personal) · [Repositorio y documentación del backend](https://github.com/Anita023/Trabajo_Final)

## Funcionalidades

- Registro por correo, verificación con un código de seis dígitos, reenvío del código, inicio y cierre de sesión.
- Acceso con Google mediante OAuth y PKCE, sujeto a la configuración del entorno y a las pruebas pendientes indicadas abajo.
- Alta y edición unificadas de personas con teléfonos y perfiles opcionales, edad del servidor y seguimiento de escrituras parciales.
- Directorio de personas con tarjetas, datos de contacto, búsqueda y detalle. CRUD independientes con filtros de teléfonos y perfiles, recuento por red y apertura de enlaces HTTP o HTTPS.
- Generación de reportes en el servicio de reportes, descarga en web y uso compartido en Android.
- Panel con saludo, cantidades obtenidas de la API y accesos al alta, al directorio y a Reportes. Las seis pestañas requieren una sesión.

## Tecnologías y versiones

Versiones resueltas en [package-lock.json](package-lock.json). La aplicación declara la versión `1.0.0` en [app.json](app.json).

| Tecnología | Versión |
|---|---|
| Expo | SDK 58 · paquete `58.1.1` |
| React y React DOM | `19.3.0` |
| React Native y React Native Web | `0.88.1` y `0.21.4` |
| Expo Router | `58.0.34` |
| Axios | `1.22.0` |
| Expo Dev Client | `58.0.22` |
| Expo WebBrowser y Expo Crypto | `58.1.0` y `58.0.9` |
| Expo SecureStore | `58.0.3` |
| Expo FileSystem y Expo Sharing | `58.0.16` y `58.0.24` |

## Arquitectura y archivos principales

El frontend se integra con los servicios independientes de autenticación, gestión y reportes. Autenticación administra cuentas, códigos de verificación y OAuth en el esquema `authentication` de PostgreSQL. Gestión administra personas, teléfonos, redes y perfiles sociales en `personal_management`. Reportes genera PDF y consulta `GET /api/usuarios/completo` en Gestión por HTTPS, reenviando el JWT. Reportes opera sin conexión propia a PostgreSQL. Expo Router carga las pantallas desde `app/`. Las pantallas usan componentes reutilizables y un contexto de autenticación. La capa de servicios crea un cliente Axios por API. Los módulos con sufijo `.web.js` implementan las variantes web de OAuth y entrega de PDF.

| Ubicación | Responsabilidad |
|---|---|
| [app/](app/) | Stack raíz en [`_layout.js`](app/_layout.js), Tabs protegidas en `app/(tabs)/` y tratamiento del enlace de retorno Android en [`+native-intent.js`](app/+native-intent.js). |
| [components/](components/) | Formularios, selectores, detalle de registros, pantalla reutilizable de gestión y botones de acceso social. |
| [context/AuthContext.js](context/AuthContext.js) | Inicio, restauración, invalidación y cierre de sesión. |
| [services/](services/) | Clientes Axios y operaciones de autenticación, OAuth, gestión y reportes. |
| [context/ColeccionesGestionContext.js](context/ColeccionesGestionContext.js) | Caché de colecciones por sesión. Comparte solicitudes simultáneas, reutiliza lecturas durante un minuto e invalida los recursos afectados tras las escrituras. |
| [utils/](utils/) | Validaciones, mensajes de error, almacenamiento del JWT y adaptadores por plataforma. |
| [constants/](constants/) | URLs, colores, definición de campos y retorno nativo de OAuth. |
| [app.json](app.json) y [vercel.json](vercel.json) | Configuración Expo para Android y web con Metro, y reescrituras de Vercel. |

### Navegación

La entrada es `expo-router/entry`. El Stack raíz espera a que `AuthContext` compruebe la sesión. El inicio de sesión (`/`), el registro (`/registro`), la verificación de correo (`/verificar`) y el retorno OAuth (`/oauth-retorno`) se gestionan en ese Stack. El aviso de privacidad (`/privacidad`) es público.

Con una sesión activa, `Stack.Protected` habilita el grupo `(tabs)`. El layout `app/(tabs)/_layout.js` organiza las seis pestañas de Expo Router. Los nombres largos se muestran en dos líneas en pantallas estrechas. Las URL conservan sus rutas porque el grupo `(tabs)` no forma parte de la URL.

| Pestaña | Ruta | Contenido |
|---|---|---|
| Inicio | `/menu` | Menú principal, accesos directos a los módulos y botón **Cerrar sesión**. |
| Personas | `/personas` | Gestión de personas. |
| Teléfonos | `/telefonos` | Gestión de teléfonos. |
| Redes sociales | `/redes-sociales` | Catálogo de redes sociales. |
| Perfiles sociales | `/perfiles-sociales` | Gestión de los perfiles asociados a personas. |
| Reportes | `/reportes` | Generación del reporte PDF de personas. |

Al cerrar sesión, la aplicación borra el JWT local, vuelve al inicio de sesión y retira el grupo protegido del historial. Si se pulsa Atrás o se vuelve a abrir una URL protegida, el Stack exige iniciar sesión.

## Instalación en Windows

Necesitas Git, npm y una versión de Node.js compatible con el lockfile. Node.js 24.3.0 o posterior dentro de la rama 24 es una opción compatible. Para compilar en Android, prepara Android Studio, el SDK, un JDK compatible y un emulador o dispositivo accesible mediante ADB. [Guía de compilación local de Expo](https://docs.expo.dev/guides/local-app-development/)

Ejecuta estos comandos en PowerShell desde la carpeta donde quieras clonar el proyecto.

```powershell
git clone --branch main https://github.com/Anita023/frontend-personal.git
Set-Location frontend-personal
npm.cmd ci
Copy-Item -LiteralPath .env.example -Destination .env
```

Ejecuta la copia al configurar un clon nuevo. Si ya tienes un `.env` local, actualiza sus valores sin sobrescribirlo con la plantilla.

### Variables de entorno

La plantilla contiene valores para desarrollo web local. Las URL son bases sin `/api` porque cada cliente incorpora el prefijo de sus rutas. Reinicia Expo si cambias la configuración local. [Plantilla de variables](.env.example)

| Variable | Ejemplo local | Comportamiento cuando se omite |
|---|---|---|
| `EXPO_PUBLIC_AUTH_API_URL` | `http://localhost:3001` | URL publicada de autenticación. |
| `EXPO_PUBLIC_GESTION_API_URL` | `http://localhost:3000` | URL publicada de gestión. |
| `EXPO_PUBLIC_REPORTES_API_URL` | `http://localhost:3002` | URL publicada de reportes. |
| `EXPO_PUBLIC_OAUTH_HABILITADO` | `false` | El acceso social se habilita solo con el valor literal `true`. |

Expo incorpora las variables `EXPO_PUBLIC_*` al código distribuido. La configuración privada de PostgreSQL, JWT y proveedores OAuth pertenece al backend.

### Ejecutar en web

```powershell
npm.cmd run web
```

Abre la dirección que muestra Expo. Para usar la web local, los servicios deben admitir el origen exacto del navegador. La comprobación del 10 de diciembre de 2026 confirmó que las API desplegadas permiten el origen publicado de Vercel y bloquean desde el navegador los orígenes locales `http://localhost:8081` y `http://127.0.0.1:8081`. Usa un backend local configurado para el origen local o una versión web servida desde un origen HTTPS ya autorizado.

### Ejecutar en Android

Para el recorrido por correo, usa Expo Go compatible con SDK 58. La copia aislada preparada para la auditoría usa los valores por defecto del código, que apuntan a Render con OAuth deshabilitado. Ejecuta desde la raíz del proyecto. Si ya estás en una copia limpia con las dependencias instaladas y las URL HTTPS correctas, puedes ejecutar directamente la segunda línea.

```powershell
Set-Location -LiteralPath '.expo/auditoria-etapa7'
npx.cmd expo start --go --lan --clear --port 8081
```

Conecta el teléfono y el computador a la misma red y escanea el QR en Expo Go. El QR conecta el teléfono con Metro, mientras la aplicación consulta Render por HTTPS. Usa una cuenta existente autorizada para el recorrido de solo lectura.

Para preparar una development build de Android, inicia un emulador o conecta un dispositivo con depuración USB y ejecuta el siguiente comando.

```powershell
npx.cmd expo run:android
```

Expo genera el proyecto nativo cuando hace falta e inicia Metro. Con la compilación ya instalada, puedes reiniciar Metro con el siguiente comando.

```powershell
npx.cmd expo start --dev-client
```

`npm.cmd run android` ejecuta `expo start --android` y abre un cliente en Android. OAuth requiere la development build con el esquema `frontend-personal`. El código detecta Expo Go y muestra que el acceso social necesita esa compilación.

Para servicios locales, usa direcciones alcanzables desde Android. El emulador estándar puede acceder al equipo por `10.0.2.2`. En un dispositivo físico, `localhost` apunta al propio dispositivo. Usa una dirección del equipo que el dispositivo pueda alcanzar y comprueba la conectividad. Para OAuth, el backend debe disponer de callbacks y destinos autorizados para el entorno elegido.

## Autenticación y sesión

### Correo electrónico

1. Completa nombre, correo, contraseña y confirmación en `/registro`.
2. Introduce el código recibido en `/verificar`. Desde esa pantalla puedes solicitar otro código.
3. Inicia sesión en `/` con la cuenta verificada. El frontend recibe el JWT y valida la sesión mediante `GET /api/auth/perfil` antes de guardar el token y mostrar el menú.

En el registro, Autenticación valida antes de persistir que el nombre normalizado tenga hasta 100 caracteres y el correo normalizado hasta 150. Si un campo supera el límite, responde HTTP `400` con el detalle correspondiente.

### Google y PKCE

Con el acceso social habilitado y el backend configurado, el botón de Google abre una sesión de navegador con Expo WebBrowser. El usuario autoriza el acceso en Google.

1. Para cada intento, Expo Crypto genera un verificador aleatorio de 32 bytes, representado en hexadecimal. El cliente envía su resumen SHA-256 junto con la plataforma al inicio OAuth del backend. El servidor vincula el desafío al `state`, contrasta el `state` con la cookie del navegador y consume ese estado una sola vez.
2. En web, el cliente requiere un contexto seguro y vuelve al mismo origen en `/oauth-retorno`. La pantalla completa la sesión de la ventana emergente. En Android, WebBrowser recibe `frontend-personal://oauth-retorno` y Expo Router evita abrir una segunda pantalla para ese mismo retorno.
3. El frontend comprueba el protocolo, el host, la ruta y el formato del código temporal de intercambio.
4. La app envía `code` y el verificador original a `POST /api/auth/oauth/token`. El backend también admite `codigo` y responde `401` si el código temporal es inválido, se utilizó o venció. El código es de un solo uso y vence a los cinco minutos. El JWT llega en el cuerpo de la respuesta y se valida con `/api/auth/perfil`.

Los retornos de aplicación se configuran en el backend con `APP_REDIRECT_WEB_URL` y `APP_REDIRECT_ANDROID_URL`. El modo académico del backend usa `OAUTH_MODO_ACADEMICO=true` y `plataforma=academico` para volver a `/api/auth/oauth/resultado` mediante `APP_REDIRECT_URL`. Con navegador y Postman se puede intercambiar el código temporal de un solo uso con su verificador PKCE. El JWT se recibe en la respuesta del canje y queda fuera de la URL. Los destinos de web y Android se configuran por separado.

### Almacenamiento y protección

- En **web**, el JWT se guarda en `sessionStorage`. Puede restaurarse al recargar la pestaña y el almacenamiento es accesible a JavaScript del mismo origen.
- En **Android**, se guarda con Expo SecureStore.
- Al reabrir la aplicación, `AuthContext` comprueba el perfil con el JWT guardado. Si el backend lo rechaza con `401` o `403` durante esa comprobación, intenta borrar el token. Un fallo de conexión durante la restauración permite reintentar.
- Cerrar sesión elimina el JWT local. Si una operación de gestión o reportes devuelve `401`, la pantalla invalida la sesión. El código vuelve a solicitar un inicio de sesión cuando el token deja de ser válido.
- Las rutas protegidas del cliente controlan la navegación. Los servicios validan el JWT para autorizar las solicitudes. Axios lo añade como encabezado `Authorization: Bearer` en las operaciones que requieren sesión. El código temporal de OAuth se canjea antes de guardar el JWT.

## Gestión de registros

Los módulos usan listados con tarjetas, filtros, detalle y confirmación de eliminación. Personas usa su propio formulario unificado y reutiliza los campos de los CRUD independientes.

| Módulo | Operaciones y reglas |
|---|---|
| Personas | Registra y edita los datos personales, teléfonos y perfiles desde un formulario unificado. Muestra la edad calculada por la API. La eliminación de una persona es lógica en el backend. |
| Teléfonos | Asocia el teléfono con una persona. Permite editar número, tipo y estado activo. Los tipos son Celular, Fijo, Trabajo y Otro. El propietario queda fijo al editar. |
| Redes sociales | Administra el catálogo por nombre. La interfaz muestra un conflicto si el nombre está duplicado o se intenta eliminar una red vinculada a un perfil. |
| Perfiles sociales | Asocia una persona, una red y una URL. La clave combina red y persona. Al editar se cambia la URL, con la asociación fija. La interfaz informa si la asociación ya existe. |

### Validación y errores

Los formularios de acceso validan correo y código de seis dígitos. Al registrarte, usa una contraseña de al menos ocho caracteres, con una mayúscula, una minúscula y un número. El formulario conserva el máximo de 72 bytes UTF-8 y pide que la confirmación coincida. Gestión comprueba campos requeridos, fechas válidas y no futuras, teléfonos de 7 a 15 dígitos con `+` inicial opcional, y URL de perfiles con HTTP o HTTPS.

Los microservicios centralizan los errores en `{ error, detalles }`. Las pantallas muestran mensajes para errores de validación, registros inexistentes, conflictos, sesión vencida, conexión y tiempos de espera según la operación. Si una escritura del CRUD independiente tarda demasiado, actualiza la lista antes de repetirla para comprobar el resultado.

El formulario unificado crea la persona y usa el ID de su respuesta para asociar teléfonos y perfiles. La edición reutiliza las asociaciones que devuelve `GET /api/usuarios/:id`. Si faltan, consulta `/api/telefonos/usuario/:usuarioId` y `/api/perfiles-sociales/usuario/:usuarioId`. Los perfiles existentes conservan la clave `redSocialId/usuarioId`. El formulario envía solo las altas, actualizaciones y bajas necesarias y pide confirmación antes de las bajas. Ante una respuesta incierta consulta por clave o compara los registros nuevos. Si el resultado sigue ambiguo, conserva la operación pendiente de confirmación. [Colección de contratos REST en Postman](https://github.com/Anita023/Trabajo_Final/blob/main/postman/Trabajo_Final.postman_collection.json)

## Reportes PDF y comunicación con las API

En **Reportes PDF**, la app solicita `GET /api/reportes/personas` con el JWT. El servicio genera el PDF de personas activas e incluye sus teléfonos activos e inactivos con número, tipo y estado. Las secciones vacías de teléfonos o perfiles sociales indican «Sin registros». El cliente recibe los bytes y comprueba la firma del archivo antes de entregarlo. Reportes expone `Content-Disposition` al origen web autorizado. El cliente usa ese nombre si está disponible y cumple el formato esperado. En caso contrario, genera un nombre con la fecha de Bogotá.

- En **web**, abre **Informes PDF** y selecciona **Generar y descargar PDF**. La aplicación crea un Blob e inicia la descarga en el navegador. Revisa la carpeta de descargas.
- En **Android**, escribe una copia en caché y abre el menú del sistema para guardar o compartir el archivo cuando Expo Sharing está disponible.

| Servicio | Uso | Endpoint público de estado |
|---|---|---|
| Autenticación | Cuenta, sesión y OAuth bajo `/api/auth`. | [Autenticación](https://personal-autenticacion.onrender.com) |
| Gestión | Personas, teléfonos, redes y perfiles bajo `/api`. | [Gestión](https://personal-gestion.onrender.com) |
| Reportes | Generación del PDF de personas. | [Reportes](https://personal-reportes.onrender.com) |

Los clientes Axios usan 20 segundos por defecto. Las solicitudes de autenticación, canje OAuth y gestión usan 65 segundos. La solicitud del PDF usa 90 segundos. La navegación hacia Google se abre con WebBrowser.

En el plan gratuito de Render, un servicio puede quedar suspendido tras 15 minutos sin tráfico y tardar alrededor de un minuto en responder al reactivarse. Por eso una consulta de estado puede agotar su plazo durante el primer acceso. El PDF también depende de la disponibilidad de gestión. [Documentación del plan gratuito de Render](https://render.com/docs/free#spinning-down-on-idle)

## Despliegue web en Vercel

Configura el repositorio en Vercel con `main` como rama de producción, las URL HTTPS de los servicios y las variables públicas del entorno. Para una compilación solo web, establece como comando de build `npx expo export --platform web` y como directorio de salida `dist`. Las reescrituras de [vercel.json](vercel.json) sirven `index.html` al cargar directamente rutas como `/personas` y `/oauth-retorno`.

Para exportar solo la versión web desde PowerShell, ejecuta el siguiente comando.

```powershell
npx.cmd expo export --platform web
```

El script `npm.cmd run build` exporta las plataformas declaradas, web y Android. La exportación de Android genera los artefactos JavaScript y recursos de Expo. La instalación de una app Android requiere compilar el binario con el flujo nativo descrito arriba.

## APK para la entrega académica

La aplicación Android aparece como **Gestión de Personal**. Usa el paquete `com.sena.frontendpersonal`, la versión `1.0.0`, `versionCode` 1 y el retorno Google OAuth `frontend-personal://oauth-retorno`. El icono, su capa adaptativa y el símbolo de la pantalla de arranque están en `assets/` como PNG cuadrados de 1024 × 1024. Android aplica la máscara del lanzador sobre el fondo azul oscuro. [Guía de iconos y arranque de Expo](https://docs.expo.dev/develop/user-interface/splash-screen-and-app-icon/)

El perfil `preview` de [eas.json](eas.json) genera una **APK de distribución interna** con el JavaScript empaquetado. La aplicación instalada funciona de forma independiente de Expo Go y Metro. El perfil fija las tres URL HTTPS de Render y habilita Google OAuth con PKCE. Las variables son públicas y `.easignore` excluye los archivos `.env`, credenciales, copias de auditoría, pruebas y la ruta pendiente de eliminación de cuentas. La APK requiere conexión para consumir los servicios de producción. [Compilar una APK con EAS](https://docs.expo.dev/build-reference/apk/) · [Reglas de exclusión de EAS](https://docs.expo.dev/build-reference/easignore/)

### Vincular el proyecto y compilar

Ejecuta desde la raíz del repositorio original. Inicia sesión con la cuenta de Expo propietaria del proyecto o con acceso a su organización. `init` permite elegir el proyecto correcto y guarda su identificador público en `app.json`. Si ya tienes un ID autorizado, usa la segunda opción de vinculación en lugar del `init` interactivo. [Referencia de comandos EAS](https://docs.expo.dev/eas/cli/)

```powershell
Set-Location -LiteralPath 'C:\Users\ANA MARIA\frontend-personal'
npx.cmd --yes eas-cli@latest login
npx.cmd --yes eas-cli@latest whoami
npx.cmd --yes eas-cli@latest init
# Alternativa con un ID existente: npx.cmd --yes eas-cli@latest init --id '<UUID-del-proyecto-Expo>'
npx.cmd --yes eas-cli@latest project:info
```

Después de vincular, incorpora el ID de EAS en el próximo commit de entrega. El perfil exige un árbol de trabajo limpio. Si es la primera compilación de este paquete, EAS puede generar y custodiar la clave de firma. Para actualizar una APK anterior instalada con el mismo paquete, utiliza la misma clave de firma y un `versionCode` adecuado para esa publicación.

Cuando se autorice iniciar la compilación, ejecuta:

```powershell
npx.cmd --yes eas-cli@latest build --platform android --profile preview
```

Descarga la APK desde el enlace que emita EAS. En el dispositivo, verifica el icono, el arranque, el inicio por correo y por Google, las seis pestañas, el PDF y el cierre de sesión. El retorno efectivo de Google y la instalación se comprueban con el binario firmado.

### Archivos del próximo commit de entrega

Esta lista incluye la modernización aprobada y la preparación de la APK. Desde la raíz, revisa el diff y agrega únicamente estas rutas cuando se autorice preparar el commit:

```powershell
git add -- '.gitignore' '.easignore' 'README.md' 'app.json' 'eas.json' 'package.json' 'package-lock.json' `
  'app/(tabs)/_layout.js' 'app/(tabs)/menu.js' 'app/(tabs)/personas.js' 'app/(tabs)/reportes.js' 'app/privacidad.js' `
  'assets/icono-adaptativo.png' 'assets/icono-aplicacion.png' 'assets/splash-icono.png' `
  'components/AccesoOAuth.js' 'components/BotonPrincipal.js' 'components/FormularioAuth.js' 'components/FormularioGestion.js' `
  'components/FormularioPersonaCompleta.js' 'components/ListadoGestion.js' 'components/PantallaGestion.js' `
  'components/PantallaPersonal.js' 'components/PantallaPersonas.js' 'components/PanelGestion.js' `
  'context/ColeccionesGestionContext.js' 'services/gestion.js' 'services/oauth.js' `
  'test/catalogosGestion.test.mjs' 'test/edicionPersona.test.mjs' 'test/integracionAxios.test.mjs' 'test/navegacion.test.mjs' `
  'test/oauthGoogle.test.mjs' 'test/panelPersonas.test.mjs' 'test/registroPersona.test.mjs' 'test/reportes.test.mjs' `
  'utils/catalogosGestion.js' 'utils/coleccionesGestion.js' 'utils/gestion.js' 'utils/navegadorOAuth.js' `
  'utils/personas.js' 'utils/registroPersona.js' 'utils/urlPerfil.js'
git diff --cached --check
git diff --cached --name-only
```

Los cambios locales de eliminación de cuentas se guardaron aparte en `.expo/pendientes-eliminacion-cuentas/`, con la página y un parche reversible. `app/privacidad.js` conserva únicamente la actualización de Google OAuth entre los cambios propuestos para este commit.

## Validación y limitaciones

### Auditoría del 10 de diciembre de 2026

**46 pruebas de frontend aprobadas.** Incluyen validaciones, rutas protegidas, Google PKCE, alta y edición completas, fallos parciales, reconciliación, recuentos, filtros, PDF e integración con Axios mediante un adaptador de prueba. La auditoría verificó las exportaciones web y Android con caché de Metro limpia en una copia separada de los cambios de eliminación de cuentas. Las pruebas del frontend usan datos ficticios.

```powershell
node --test test/*.test.mjs
npm.cmd run build -- --clear
git diff --check
```

### Diagnóstico de conectividad

Se midieron dos `GET /` consecutivos y se enviaron preflights `OPTIONS` de solo lectura a las rutas del flujo. Los `GET` protegidos sin credenciales devolvieron `401` en los tres servicios.

| Servicio | GET / inicial | GET / siguiente | Preflight Vercel | Preflight localhost y 127.0.0.1 |
|---|---:|---:|---|---|
| Autenticación | 200 · 17,60 s | 200 · 0,37 s | 204 con origen autorizado | 200 sin encabezado de autorización de origen |
| Gestión | 200 · 12,61 s | 200 · 0,37 s | 204 con origen autorizado | 401 sin encabezado de autorización de origen |
| Reportes | 200 · 17,64 s | 200 · 0,34 s | 204 con origen autorizado | 200 sin encabezado de autorización de origen |

- **Web local contra Render.** La falta de `Access-Control-Allow-Origin` para los dos orígenes locales explica el `Network Error` de Axios en el navegador. Incluso un preflight con HTTP 200 requiere el encabezado. Se comprobó también que un origen ajeno quedó sin autorización.
- **Vercel.** El origen `https://frontend-personal-gamma.vercel.app` obtuvo los permisos esperados para JSON, JWT y descarga. Reportes expone `Content-Disposition`. La prueba de CORS comprueba la comunicación disponible para ese origen. La versión desplegada puede diferir del código local de esta auditoría.
- **Expo Go.** Las solicitudes nativas no aplican CORS del navegador. Si el QR abre la app y la API falla, comprueba que la VPN, el DNS o la red del teléfono permitan HTTPS hacia Render. Si el QR falla antes de abrir la app, verifica la conexión LAN a Metro. En un dispositivo, `localhost` se refiere al teléfono. [Documentación de red de React Native](https://reactnative.dev/docs/network)
- **Arranque en frío.** La diferencia entre la primera y la segunda respuesta es compatible con el arranque en frío. Las mediciones quedaron dentro de los plazos de Axios. Render documenta que un servicio gratuito puede suspenderse tras 15 minutos sin tráfico y tardar cerca de un minuto en volver a atender solicitudes. [Documentación de Render](https://render.com/docs/free#spinning-down-on-idle)

### Recorrido manual pendiente

Usa una cuenta de prueba existente. Ejecuta las escrituras, incluidas las bajas y cualquier alta de cuenta, en un entorno de pruebas o en producción únicamente con autorización explícita.

| Paso | Qué verificar |
|---|---|
| Correo | Inicia sesión con una cuenta verificada. Comprueba que se abra Inicio con el nombre de la cuenta. En un entorno autorizado, verifica también registro, código y reenvío. |
| Google | Usa una versión web autorizada o una development build de Android con Google configurado. Verifica apertura del proveedor, retorno a la app y acceso al menú. Expo Go se utiliza para el recorrido por correo. [Guía OAuth de Expo](https://docs.expo.dev/guides/authentication/) |
| Navegación | Recorre Inicio, Personas, Teléfonos, Redes sociales, Perfiles sociales y Reportes. Prueba los tres accesos rápidos del menú. |
| Alta y consulta | Registra una persona ficticia con un teléfono activo, otro inactivo y un perfil. Comprueba el ID, la edad y las tres secciones del detalle. Prueba también un alta sin datos de contacto y el rechazo de dos perfiles para la misma red. |
| Edición | Modifica ciudad y fecha, cambia el estado de un teléfono, agrega un teléfono y modifica una URL. Marca un registro para eliminar, cancela y comprueba que sigue presente. Repite y confirma la baja. Verifica que los registros editados conserven sus IDs. |
| CRUD independientes | Crea, consulta, edita y elimina teléfonos, redes y perfiles ficticios. Comprueba el conflicto al intentar borrar una red asociada y la apertura de una URL válida. Elimina las asociaciones antes de eliminar su red de prueba. |
| Indicadores y filtros | Anota las cantidades iniciales. Tras cada alta o baja vuelve a Inicio y comprueba el cambio esperado. Prueba búsquedas con y sin tildes y filtros por estado, tipo y red. |
| Recuperación | En un entorno de pruebas, interrumpe la conexión durante un guardado con varias operaciones. Restáurala, usa **Comprobar y continuar** y verifica que el formulario conserve los pasos confirmados. |
| PDF | Genera el PDF. Abre la descarga en web y comprueba el menú de compartir en Android. Verifica el contenido y el reintento después de un fallo de conexión. |
| Cierre y rutas privadas | Cierra sesión, pulsa Atrás y abre directamente `/personas` y `/reportes` en web. Debe solicitar inicio de sesión. |

La auditoría de producción se limitó a solicitudes sin credenciales. El circuito autenticado con Google, las escrituras reales y la descarga o el menú de compartir en dispositivo siguen pendientes. La exportación de Android verifica el paquete de Expo. La recuperación de escrituras parciales se conserva en memoria durante el formulario. Para garantizar un guardado atómico y reintentos inequívocos ante escrituras concurrentes se requiere soporte transaccional e idempotencia en la API.


## Autoría

Proyecto académico individual del SENA de **Anita023**, orientado a integrar una aplicación React Native con microservicios de autenticación, gestión de personal y reportes.
