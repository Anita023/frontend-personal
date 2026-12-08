# Gestión de personal · Frontend

Aplicación académica para web y Android que permite registrar personas, administrar sus teléfonos y perfiles sociales, y obtener reportes PDF. El acceso requiere una cuenta verificada. El frontend presenta la interfaz y delega autenticación, persistencia y generación de reportes a tres microservicios.

[Aplicación web en Vercel](https://frontend-personal-gamma.vercel.app/) · [Repositorio del frontend](https://github.com/Anita023/frontend-personal) · [Repositorio y documentación del backend](https://github.com/Anita023/Trabajo_Final)

## Funcionalidades

- Registro por correo, verificación con un código de seis dígitos, reenvío del código, inicio y cierre de sesión.
- Acceso con Google y Facebook mediante OAuth y PKCE, sujeto a la configuración del entorno y a las pruebas pendientes indicadas abajo.
- Listado, búsqueda en pantalla, consulta, creación, edición y eliminación de personas, teléfonos, redes sociales y perfiles sociales.
- Generación de reportes en el servicio de reportes, descarga en web y uso compartido en Android.
- Consulta independiente del estado de los tres servicios desde el menú.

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
| [hooks/useEstadoServicios.js](hooks/useEstadoServicios.js) | Consulta en paralelo del estado de cada servicio y presentación de resultados independientes. |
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

Abre la dirección que muestra Expo. En desarrollo se admiten `http://localhost:8081` y `http://127.0.0.1:8081` por defecto. En producción los servicios exigen el origen de Vercel en `CORS_ORIGINS`. Gestión y reportes también admiten `CORS_ORIGIN` como alternativa si la variable plural está vacía o ausente.

### Ejecutar en Android

Para el recorrido sin OAuth, usa Expo Go compatible con SDK 58. Conecta el teléfono y el computador a la misma red y escanea el QR de Expo. Para usar los servicios publicados, configura las tres URL HTTPS de Render en las variables públicas y deja `EXPO_PUBLIC_OAUTH_HABILITADO=false`.

```powershell
npm.cmd start -- --go --lan --port 8081
```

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

### Google, Facebook y PKCE

Con el acceso social habilitado y el backend configurado, los botones de Google y Facebook abren una sesión de navegador con Expo WebBrowser. El usuario autoriza el acceso en el proveedor.

1. Para cada intento, Expo Crypto genera un verificador aleatorio de 32 bytes, representado en hexadecimal. El cliente envía su resumen SHA-256 junto con la plataforma al inicio OAuth del backend. El servidor vincula el desafío al `state`, contrasta el `state` con la cookie del navegador y consume ese estado una sola vez.
2. En web, el cliente requiere un contexto seguro y vuelve al mismo origen en `/oauth-retorno`. La pantalla completa la sesión de la ventana emergente. En Android, WebBrowser recibe `frontend-personal://oauth-retorno` y Expo Router evita abrir una segunda pantalla para ese mismo retorno.
3. El frontend comprueba protocolo, host, ruta y formato del retorno. Si Facebook solicita verificar el correo, el usuario introduce el código de seis dígitos y la app obtiene el código temporal de intercambio.
4. La app envía `code` y el verificador original a `POST /api/auth/oauth/token`. El backend también admite `codigo` y responde `401` si el código temporal es inválido, se utilizó o venció. El código es de un solo uso y vence a los cinco minutos. El JWT llega en el cuerpo de la respuesta y se valida con `/api/auth/perfil`.

Los retornos de aplicación se configuran en el backend con `APP_REDIRECT_WEB_URL` y `APP_REDIRECT_ANDROID_URL`. El modo académico del backend usa `OAUTH_MODO_ACADEMICO=true` y `plataforma=academico` para volver a `/api/auth/oauth/resultado` mediante `APP_REDIRECT_URL`. Con navegador y Postman se puede intercambiar el código temporal de un solo uso con su verificador PKCE. El JWT se recibe en la respuesta del canje y queda fuera de la URL. Los destinos de web y Android se configuran por separado.

### Almacenamiento y protección

- En **web**, el JWT se guarda en `sessionStorage`. Puede restaurarse al recargar la pestaña y el almacenamiento es accesible a JavaScript del mismo origen.
- En **Android**, se guarda con Expo SecureStore.
- Al reabrir la aplicación, `AuthContext` comprueba el perfil con el JWT guardado. Si el backend lo rechaza con `401` o `403` durante esa comprobación, intenta borrar el token. Un fallo de conexión durante la restauración permite reintentar.
- Cerrar sesión elimina el JWT local. Si una operación de gestión o reportes devuelve `401`, la pantalla invalida la sesión. El código vuelve a solicitar un inicio de sesión cuando el token deja de ser válido.
- Las rutas protegidas del cliente controlan la navegación. Los servicios validan el JWT para autorizar las solicitudes. Axios lo añade como encabezado `Authorization: Bearer` en las operaciones que requieren sesión. El código temporal de OAuth se canjea antes de guardar el JWT.

## Gestión de registros

Los cuatro módulos comparten una pantalla con listado, filtro de texto, consulta de detalle, formulario de alta y edición, y confirmación de eliminación.

| Módulo | Operaciones y reglas |
|---|---|
| Personas | Registra y actualiza nombre, apellido, fecha de nacimiento y ciudad. Consulta los datos de la persona. La eliminación que solicita la interfaz es lógica en el backend. |
| Teléfonos | Asocia el teléfono con una persona. Permite editar número, tipo y estado activo. Los tipos son Celular, Fijo, Trabajo y Otro. El propietario queda fijo al editar. |
| Redes sociales | Administra el catálogo por nombre. La interfaz muestra un conflicto si el nombre está duplicado o se intenta eliminar una red vinculada a un perfil. |
| Perfiles sociales | Asocia una persona, una red y una URL. La clave combina red y persona. Al editar se cambia la URL, con la asociación fija. La interfaz informa si la asociación ya existe. |

### Validación y errores

Los formularios de acceso validan correo y código de seis dígitos. Al registrarte, usa una contraseña de al menos ocho caracteres, con una mayúscula, una minúscula y un número. El formulario conserva el máximo de 72 bytes UTF-8 y pide que la confirmación coincida. Gestión comprueba campos requeridos, fechas válidas y no futuras, teléfonos de 7 a 15 dígitos con `+` inicial opcional, y URL de perfiles con HTTP o HTTPS.

Los microservicios centralizan los errores en `{ error, detalles }`. Las pantallas muestran mensajes para errores de validación, registros inexistentes, conflictos, sesión vencida, conexión y tiempos de espera según la operación. Los servicios registran fecha UTC, método, plantilla de ruta, estado HTTP y duración, sin copiar cuerpos, parámetros ni credenciales. Si una escritura tarda demasiado, actualiza la lista antes de repetirla para comprobar si el backend guardó el cambio.

## Reportes PDF y comunicación con las API

En **Reportes PDF**, la app solicita `GET /api/reportes/personas` con el JWT. El servicio genera el PDF de personas activas e incluye sus teléfonos activos e inactivos con número, tipo y estado. Las secciones vacías de teléfonos o perfiles sociales indican «Sin registros». El cliente recibe los bytes y comprueba la firma del archivo antes de entregarlo. Reportes expone `Content-Disposition` al origen web autorizado. El cliente usa ese nombre si está disponible y cumple el formato esperado. En caso contrario, genera un nombre con la fecha de Bogotá.

- En **web**, abre **Informes PDF** y selecciona **Generar y descargar PDF**. La aplicación crea un Blob e inicia la descarga en el navegador. Revisa la carpeta de descargas.
- En **Android**, escribe una copia en caché y abre el menú del sistema para guardar o compartir el archivo cuando Expo Sharing está disponible.

| Servicio | Uso | Endpoint público de estado |
|---|---|---|
| Autenticación | Cuenta, sesión y OAuth bajo `/api/auth`. | [Autenticación](https://personal-autenticacion.onrender.com) |
| Gestión | Personas, teléfonos, redes y perfiles bajo `/api`. | [Gestión](https://personal-gestion.onrender.com) |
| Reportes | Generación del PDF de personas. | [Reportes](https://personal-reportes.onrender.com) |

Los clientes Axios usan 20 segundos por defecto, incluidos los GET de estado. Las solicitudes de autenticación, canje OAuth y gestión usan 65 segundos. La solicitud del PDF usa 90 segundos. La navegación hacia el proveedor se abre con WebBrowser.

En el plan gratuito de Render, un servicio puede quedar suspendido tras 15 minutos sin tráfico y tardar alrededor de un minuto en responder al reactivarse. Por eso una consulta de estado puede agotar su plazo durante el primer acceso. El PDF también depende de la disponibilidad de gestión. [Documentación del plan gratuito de Render](https://render.com/docs/free#spinning-down-on-idle)

## Despliegue web en Vercel

Configura el repositorio en Vercel con `main` como rama de producción, las URL HTTPS de los servicios y las variables públicas del entorno. Para una compilación solo web, establece como comando de build `npx expo export --platform web` y como directorio de salida `dist`. Las reescrituras de [vercel.json](vercel.json) sirven `index.html` al cargar directamente rutas como `/personas` y `/oauth-retorno`.

Para exportar solo la versión web desde PowerShell, ejecuta el siguiente comando.

```powershell
npx.cmd expo export --platform web
```

El script `npm.cmd run build` exporta las plataformas declaradas, web y Android. La exportación de Android genera los artefactos JavaScript y recursos de Expo. La instalación de una app Android requiere compilar el binario con el flujo nativo descrito arriba.

## Validación y limitaciones

### Validaciones realizadas

El total del proyecto es de 96 pruebas automatizadas. La tabla también conserva el registro histórico de 21 comprobaciones funcionales. El [índice de las 18 evidencias seleccionadas del backend](https://github.com/Anita023/Trabajo_Final/blob/main/docs/evidencias/README.md) incluye la descarga web del PDF y señala el alcance de cada captura.

| Grupo | Aprobadas | Alcance |
|---|---:|---|
| Autenticación | 49 | Registro, errores, sesión, seguridad, proxy y retorno académico OAuth con datos ficticios o mocks. |
| Gestión | 12 | Errores, JWT y CORS con pruebas HTTP locales. |
| Reportes | 26 | Contenido y paginación del PDF, fallos de gestión y CORS. |
| Frontend | 9 | Validación del formulario, compatibilidad del inicio de sesión, protección del grupo y configuración de las seis pestañas. |
| **Total automatizadas** | **96** | Suites de Node.js. |
| Funcionales web | 10 | Comprobaciones manuales aprobadas. |
| Funcionales Android | 11 | Comprobaciones aprobadas mediante Expo Go, con OAuth deshabilitado. |

La suite del frontend se ejecuta con `node --test test/*.test.mjs`. `npm.cmd run check` terminó en modo sin conexión con las dependencias disponibles, una modalidad de validación limitada. `npm.cmd run build` exportó correctamente los paquetes web y Android con valores de ejemplo. Las pruebas funcionales Android se realizaron en Expo Go con la cuenta de prueba existente. En la comprobación manual de la navegación con Tabs, se verificaron en el celular el inicio de sesión con correo y contraseña, la presencia de las seis pestañas, la navegación entre módulos, los accesos directos del menú, la generación del reporte PDF y el cierre de sesión. Expo Go se ejecutó con OAuth deshabilitado.

Para reproducir pruebas HTTP e inicializar una base de prueba, consulta las instrucciones de Postman y SQL del backend. El README principal explica los patrones Strategy, Adapter, Repository y Chain of Responsibility en sus ubicaciones del backend. [Documentación del backend](https://github.com/Anita023/Trabajo_Final)

### Pruebas pendientes

- **Google OAuth:** el inicio de sesión funcionó según la prueba manual reportada. Falta una evidencia publicable de ese recorrido. La prueba reportada no confirma el estado de la revisión de seguridad de Google.
- **Facebook OAuth:** el flujo está implementado. La validación integral en producción sigue pendiente por las restricciones de Meta.
- OAuth en Android requiere una development build. Las comprobaciones de Expo Go se realizaron con OAuth deshabilitado.
- El retorno académico mediante `APP_REDIRECT_URL` se probó con mocks. Falta comprobar el recorrido académico completo con proveedores reales.
- El registro y las operaciones de escritura se probaron anteriormente. Después de las últimas correcciones no se repitió el recorrido integral de escritura. Actualmente no hay una base de datos aislada para repetirlo.


## Autoría

Proyecto académico individual del SENA de **Anita023**, orientado a integrar una aplicación React Native con microservicios de autenticación, gestión de personal y reportes.
