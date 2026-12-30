import { HttpErrorResponse, HttpInterceptorFn, HttpRequest, HttpResponse } from '@angular/common/http';
import { Observable, delay, dematerialize, materialize, of, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  Empleado,
  EmpleadoAlta,
  RegistroClienteRequest,
  Rol,
  Sucursal,
  TokenResponse,
} from '../models';

/**
 * Backend simulado en memoria mientras no exista la API real.
 * Usa los mismos datos de prueba que banco_maya_datos_prueba.sql.
 * Se controla con environment.mock: { auth, api }.
 * Contraseña de todos los usuarios de prueba: Prueba123
 */

const ESTADOS = [
  'Aguascalientes', 'Baja California', 'Baja California Sur', 'Campeche', 'Chiapas', 'Chihuahua',
  'Ciudad de México', 'Coahuila', 'Colima', 'Durango', 'Estado de México', 'Guanajuato', 'Guerrero',
  'Hidalgo', 'Jalisco', 'Michoacán', 'Morelos', 'Nayarit', 'Nuevo León', 'Oaxaca', 'Puebla',
  'Querétaro', 'Quintana Roo', 'San Luis Potosí', 'Sinaloa', 'Sonora', 'Tabasco', 'Tamaulipas',
  'Tlaxcala', 'Veracruz', 'Yucatán', 'Zacatecas',
];

const DEPARTAMENTOS = ['Atención a clientes', 'Caja', 'Crédito', 'Gerencia', 'Sistemas'];

const PERMISOS_POR_ROL: Record<Rol, string[]> = {
  ADMIN: [
    'INICIAR_SESION', 'REGISTRAR_CLIENTE', 'ALTA_CUENTA', 'REGISTRAR_TARJETA', 'GENERAR_REPORTES',
    'ACTIVAR_TARJETA', 'DEPOSITO_RETIRO', 'TRANSFERENCIA', 'SOLICITAR_CANCELACION_TARJ',
    'BLOQUEO_TEMPORAL_TARJETA', 'SOLICITAR_APERTURA_CUENTA',
  ],
  EMPLEADO: ['INICIAR_SESION', 'REGISTRAR_CLIENTE', 'ALTA_CUENTA', 'REGISTRAR_TARJETA', 'GENERAR_REPORTES'],
  CLIENTE: [
    'INICIAR_SESION', 'ACTIVAR_TARJETA', 'DEPOSITO_RETIRO', 'TRANSFERENCIA',
    'SOLICITAR_CANCELACION_TARJ', 'BLOQUEO_TEMPORAL_TARJETA', 'SOLICITAR_APERTURA_CUENTA',
  ],
};

const sucursales: Sucursal[] = [
  { idSucursal: 1, nombre: 'Maya Centro', direccion: 'Av. Juárez 120', telefono: '5551000001', ciudad: 'Ciudad de México', estado: 'Ciudad de México', codigoPlaza: '180' },
  { idSucursal: 2, nombre: 'Maya Mérida', direccion: 'Calle 60 #455', telefono: '9991000002', ciudad: 'Mérida', estado: 'Yucatán', codigoPlaza: '910' },
  { idSucursal: 3, nombre: 'Maya Cancún', direccion: 'Av. Tulum 230', telefono: '9981000003', ciudad: 'Cancún', estado: 'Quintana Roo', codigoPlaza: '691' },
];

const empleados: Empleado[] = [
  { idEmpleado: 1, nombre: 'Laura', apellidoPaterno: 'Pech', apellidoMaterno: 'Canul', direccion: 'Calle 1 #10', colonia: 'Centro', ciudad: 'Ciudad de México', estado: 'Ciudad de México', codigoPostal: '06000', telefono: '5552000001', correoElectronico: 'laura.pech@bancomaya.test', departamento: 'Atención a clientes', estatus: 'ACTIVO', sucursalId: 1, fechaAlta: '2023-01-10', fechaBaja: null },
  { idEmpleado: 2, nombre: 'Carlos', apellidoPaterno: 'May', apellidoMaterno: 'Chan', direccion: 'Calle 50 #22', colonia: 'Centro', ciudad: 'Mérida', estado: 'Yucatán', codigoPostal: '97000', telefono: '9992000002', correoElectronico: 'carlos.may@bancomaya.test', departamento: 'Atención a clientes', estatus: 'ACTIVO', sucursalId: 2, fechaAlta: '2023-02-15', fechaBaja: null },
  { idEmpleado: 3, nombre: 'Sofía', apellidoPaterno: 'Ek', apellidoMaterno: 'Tun', direccion: 'Av. Cobá 8', colonia: 'SM 22', ciudad: 'Cancún', estado: 'Quintana Roo', codigoPostal: '77500', telefono: '9982000003', correoElectronico: 'sofia.ek@bancomaya.test', departamento: 'Gerencia', estatus: 'ACTIVO', sucursalId: 3, fechaAlta: '2023-03-01', fechaBaja: null },
];

interface UsuarioMock {
  idUsuario: number;
  usuario: string;
  nombre: string;
  correo: string;
  contrasena: string;
  rol: Rol;
  ultimoInicio: string | null;
}

const usuarios: UsuarioMock[] = [
  { idUsuario: 1, usuario: 'admin', nombre: 'Administrador', correo: 'admin@bancomaya.test', contrasena: 'Prueba123', rol: 'ADMIN', ultimoInicio: null },
  { idUsuario: 2, usuario: 'lpech', nombre: 'Laura Pech Canul', correo: 'laura.pech@bancomaya.test', contrasena: 'Prueba123', rol: 'EMPLEADO', ultimoInicio: null },
  { idUsuario: 3, usuario: 'cmay', nombre: 'Carlos May Chan', correo: 'carlos.may@bancomaya.test', contrasena: 'Prueba123', rol: 'EMPLEADO', ultimoInicio: null },
  { idUsuario: 4, usuario: 'sofia.ek', nombre: 'Sofía Ek Tun', correo: 'sofia.ek@bancomaya.test', contrasena: 'Prueba123', rol: 'EMPLEADO', ultimoInicio: null },
  { idUsuario: 5, usuario: 'mhernan', nombre: 'Miguel Hernández López', correo: 'miguel.h@correo.test', contrasena: 'Prueba123', rol: 'CLIENTE', ultimoInicio: null },
  { idUsuario: 6, usuario: 'acocom', nombre: 'Ana Cocom Xool', correo: 'ana.cocom@correo.test', contrasena: 'Prueba123', rol: 'CLIENTE', ultimoInicio: null },
  { idUsuario: 7, usuario: 'jramirez', nombre: 'Jorge Ramírez Pool', correo: 'jorge.r@correo.test', contrasena: 'Prueba123', rol: 'CLIENTE', ultimoInicio: null },
];

let siguienteCliente = 4;

const normalizar = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

const conSucursal = (e: Empleado): Empleado => ({
  ...e,
  sucursalNombre: sucursales.find((s) => s.idSucursal === e.sucursalId)?.nombre,
});

const ok = <T>(body: T, status = 200) => of(new HttpResponse({ status, body }));

const error = (status: number, mensaje: string) =>
  throwError(() => new HttpErrorResponse({ status, error: { mensaje }, statusText: mensaje }));

function rutear(req: HttpRequest<unknown>): Observable<HttpResponse<unknown>> {
  const ruta = req.url.replace(environment.apiUrl, '');
  const { method } = req;

  // ---------- Catálogos ----------
  if (method === 'GET' && ruta === '/catalogos/estados') return ok(ESTADOS);
  if (method === 'GET' && ruta === '/catalogos/departamentos') return ok(DEPARTAMENTOS);
  if (method === 'GET' && ruta === '/sucursales') return ok(sucursales);

  // ---------- Empleados ----------
  if (method === 'GET' && ruta === '/empleados') {
    const p = req.params;
    const nombre = p.get('nombre') ? normalizar(p.get('nombre')!) : '';
    const estatus = p.get('estatus');
    const sucursalId = p.get('sucursalId') ? Number(p.get('sucursalId')) : null;
    const depto = p.get('departamento');

    const res = empleados
      .filter((e) => !nombre || normalizar(`${e.nombre} ${e.apellidoPaterno} ${e.apellidoMaterno ?? ''}`).includes(nombre))
      .filter((e) => !estatus || e.estatus === estatus)
      .filter((e) => !sucursalId || e.sucursalId === sucursalId)
      .filter((e) => !depto || e.departamento === depto)
      .map(conSucursal);
    return ok(res);
  }

  if (method === 'POST' && ruta === '/empleados') {
    const alta = req.body as EmpleadoAlta;
    if (alta.correoElectronico && empleados.some((e) => normalizar(e.correoElectronico ?? '') === normalizar(alta.correoElectronico!))) {
      return error(409, 'Ya existe un empleado con ese correo electrónico');
    }
    const nuevo: Empleado = {
      ...alta,
      idEmpleado: Math.max(...empleados.map((e) => e.idEmpleado)) + 1,
      fechaAlta: new Date().toISOString().slice(0, 10),
      fechaBaja: null,
    };
    empleados.push(nuevo);
    return ok(conSucursal(nuevo), 201);
  }

  // ---------- Registro de cliente ----------
  return error(404, `Mock: no existe ${method} ${ruta}`);
}

/**
 * Imita a BancoMayaAutenticacion (mismo contrato que el backend real):
 * POST authUrl?grant_type=client_credentials + Authorization: Basic base64(usuario:contraseña).
 */
function solicitarToken(req: HttpRequest<unknown>): Observable<HttpResponse<unknown>> {
  if (req.method !== 'POST') return errorApi(405, 'Metodo no permitido');
  if (req.params.get('grant_type') !== 'client_credentials') {
    return errorApi(400, 'El parametro grant_type debe ser client_credentials');
  }
  const basic = req.headers.get('Authorization') ?? '';
  if (!/^basic /i.test(basic)) return errorApi(400, 'Falta header de autorizacion Basic');

  let decodificado: string;
  try {
    const bytes = Uint8Array.from(atob(basic.slice(6).trim()), (c) => c.charCodeAt(0));
    decodificado = new TextDecoder().decode(bytes);
  } catch {
    return errorApi(400, 'El header de autorizacion no es Base64 valido');
  }
  const sep = decodificado.indexOf(':');
  if (sep < 0) return errorApi(400, 'El header de autorizacion debe tener el formato usuario:contrasena');

  const clave = normalizar(decodificado.slice(0, sep));
  const contrasena = decodificado.slice(sep + 1);
  const u = usuarios.find((x) => x.usuario === clave || normalizar(x.correo) === clave);
  if (!u || u.contrasena !== contrasena) return errorApi(401, 'Usuario o contrasena incorrectos');

  const respuesta: TokenResponse = {
    access_token: `mock-token-${u.idUsuario}-${Date.now()}`,
    token_type: 'Bearer',
    expires_in: 30 * 60,
    client_id: 'banco-maya-web',
    canal: 'WEB',
    usuario: { idUsuario: u.idUsuario, usuario: u.usuario, nombre: u.nombre, rol: u.rol, permisos: PERMISOS_POR_ROL[u.rol] },
    ultimoInicioSesion: u.ultimoInicio,
  };
  u.ultimoInicio = new Date().toISOString();
  return ok(respuesta);
}

/**
 * Imita a BancoMayaClientes: POST {clientesUrl}/registro (mismos mensajes y formato de error).
 * Los usuarios registrados quedan en memoria hasta recargar la página.
 */
function registrarCliente(req: HttpRequest<unknown>): Observable<HttpResponse<unknown>> {
  if (req.method !== 'POST' || !req.url.endsWith('/registro')) return errorApi(404, 'Recurso no encontrado');
  const { datosPersonales, credenciales } = req.body as RegistroClienteRequest;
  const usuario = credenciales.usuario.trim();
  if (usuarios.some((u) => u.usuario.toLowerCase() === usuario.toLowerCase())) {
    return errorApi(409, 'El nombre de usuario ya está en uso. Elige otro.', 'credenciales.usuario');
  }
  if (usuarios.some((u) => u.correo.toLowerCase() === credenciales.correoElectronico.trim().toLowerCase())) {
    return errorApi(409, 'El correo para iniciar sesión ya está registrado.', 'credenciales.correoElectronico');
  }
  const idUsuario = Math.max(...usuarios.map((u) => u.idUsuario)) + 1;
  usuarios.push({
    idUsuario,
    usuario,
    nombre: [datosPersonales.nombre, datosPersonales.apellidoPaterno, datosPersonales.apellidoMaterno].filter(Boolean).join(' '),
    correo: credenciales.correoElectronico.trim(),
    contrasena: credenciales.contrasena,
    rol: 'CLIENTE',
    ultimoInicio: null,
  });
  return ok({ idCliente: siguienteCliente++, idUsuario }, 201);
}

/** Error con el mismo cuerpo (RespuestaError) que BancoMayaAutenticacion y BancoMayaClientes. */
const errorApi = (status: number, reasonPhrase: string, campo?: string) =>
  throwError(
    () =>
      new HttpErrorResponse({
        status,
        statusText: reasonPhrase,
        error: {
          code: String(status), description: reasonPhrase, businessMessage: 'Operacion Fallida', reasonPhrase,
          timeStamp: new Date().toISOString(), ...(campo ? { errores: { [campo]: reasonPhrase } } : {}),
        },
      }),
  );

export const mockBackendInterceptor: HttpInterceptorFn = (req, next) => {
  let respuesta$: Observable<HttpResponse<unknown>>;
  if (environment.mock.auth && req.url.startsWith(environment.authUrl)) respuesta$ = solicitarToken(req);
  else if (environment.mock.clientes && req.url.startsWith(environment.clientesUrl)) respuesta$ = registrarCliente(req);
  else if (environment.mock.api && req.url.startsWith(environment.apiUrl)) respuesta$ = rutear(req);
  else return next(req);
  // materialize/dematerialize para que también los errores lleguen con retraso de red simulado
  return respuesta$.pipe(materialize(), delay(400), dematerialize());
};
