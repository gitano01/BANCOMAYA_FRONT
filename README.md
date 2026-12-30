# Banco Maya — Front (Angular 18)

Proyecto educativo. Front basado en los mockups del proyecto; BD en PostgreSQL `banco_maya`.

## Ejecutar

```bash
npm install
npm start          # http://localhost:4200
npm run build      # dist/banco-maya-front
```

## Backends reales

| Qué | Proyecto | Puerto | Pantalla |
|---|---|---|---|
| Login | `..\BancoMayaAutenticacion` | 8080 | Iniciar sesión |
| Registro de clientes | `..\BancoMayaClientes` | 8081 | Registrarse |

Los dos validan contra la BD `banco_maya` y comparten el secreto del JWT. Levántalos antes del front (ver sus README):
`& "$env:JAVA_HOMEin\java" -jar target\<proyecto>-0.0.1-SNAPSHOT.jar` con `DB_PASSWORD`.

Configuración en `src/environments/environment.ts`:

```ts
authUrl:     'http://localhost:8080/bancoMaya/api/v1/getAccessToken', // BancoMayaAutenticacion
clientesUrl: 'http://localhost:8081/bancoMaya/api/v1/clientes',       // BancoMayaClientes
apiUrl:      'http://localhost:8080/api',   // módulos que aún no tienen backend
mock: {
  auth:     false,  // true = el login lo simula el front (sin levantar BancoMayaAutenticacion)
  clientes: false,  // true = el registro lo simula el front (sin levantar BancoMayaClientes)
  api:      true,   // sucursales, empleados y catálogos siguen simulados
},
```

El mock imita los mismos contratos, mensajes y formato de error que los backends reales.

Mensajes del login: 401 → usuario o contraseña incorrectos · 403 → usuario inactivo o bloqueado ·
sin conexión → no fue posible conectar con el banco. El token vence a los 30 min (`expires_in`): la sesión se cierra
sola y el login muestra "Tu sesión expiró por seguridad" (`/login?sesion=expirada`). Un token vencido guardado en el
navegador se descarta al abrir la app.

Registro (3 pasos):

- Al finalizar crea en la BD el cliente y su usuario CLIENTE. Con ese usuario se puede iniciar sesión de inmediato.
- Si el usuario o un correo ya existen (409), se dice en qué paso corregirlo y el campo queda marcado con el mensaje
  del backend; la marca se quita al editar el valor.
- Sin conexión: "No fue posible conectar con el banco".

## Usuarios de prueba

Los mismos en la BD (`banco_maya_datos_prueba.sql`) y en el mock. Contraseña de todos: `Prueba123` (excepto `lobus`).

| Usuario | Rol |
|---|---|
| `lobus` | ADMIN — usuario real de la BD, entra por BancoMayaAutenticacion. Se crea en la pantalla **Usuarios**; su contraseña no se guarda en el repo |
| `admin` | ADMIN (ve los 6 módulos) |
| `lpech`, `cmay`, `sofia.ek` | EMPLEADO |
| `mhernan`, `acocom`, `jramirez` | CLIENTE |

También se puede entrar con el correo de inicio de sesión (ej. `ana.cocom@correo.test`). Con `mock.clientes: true`,
los usuarios registrados quedan solo en la memoria del mock hasta recargar la página y no pueden iniciar sesión
contra el backend real.

## Contrato de API

| Método | Ruta | Body / query | Respuesta | Estado |
|---|---|---|---|---|
| POST | `{authUrl}?grant_type=client_credentials` | header `Authorization: Basic base64(usuario:contraseña)` (usuario o correo, UTF-8) | `TokenResponse` (`access_token`, `token_type`, `expires_in`, `usuario{idUsuario, usuario, nombre, rol, permisos[]}`, `ultimoInicioSesion`) · 400 / 401 / 403 con `RespuestaError` | **backend real** |
| POST | `{clientesUrl}/registro` | `{ datosPersonales, credenciales }` (público) | 201 `{ idCliente, idUsuario }` · 400 / 409 con `RespuestaError` + `errores` por campo | **backend real** |
| GET | `{clientesUrl}` y `{clientesUrl}/{id}` | `Authorization: Bearer` · `?nombre&estatus` | `ClienteResponse[]` / `ClienteResponse` (ADMIN y EMPLEADO; CLIENTE solo el suyo) | backend real, sin pantalla aún |
| GET | `/catalogos/estados` | — | `string[]` | mock |
| GET | `/catalogos/departamentos` | — | `string[]` | mock |
| GET | `/sucursales` | — | `Sucursal[]` | mock |
| GET | `/empleados` | `?nombre&estatus&sucursalId&departamento` | `Empleado[]` (con `sucursalNombre`) | mock |
| POST | `/empleados` | `EmpleadoAlta` | `Empleado` · 409 + `{ mensaje }` | mock |

Los tipos están en `src/app/core/models.ts`. `departamento` viaja como nombre (tabla `departamento`); el backend lo
traduce a `empleado.departamento_id`. El token se envía como `Authorization: Bearer <token>` en las demás peticiones;
un 401 cierra la sesión.

## Estructura

```
src/app/
  core/
    auth/        AuthService (signals), guards, interceptor del token
    mock/        backend simulado en memoria (login y registro opcionales + módulos sin backend)
    services/    servicios HTTP (catálogos, sucursales, empleados, registro)
    models.ts
  layout/        encabezado público y privado
  shared/        logo, iconos SVG, modal de éxito
  pages/         login, registro (3 pasos), inicio, empleados, en-construccion
```

Sin dependencias extra de UI: solo Angular 18 (standalone, signals, control flow, reactive forms).
