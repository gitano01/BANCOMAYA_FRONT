// Modelos del front. Reflejan las tablas de la BD banco_maya.

export type Rol = 'ADMIN' | 'EMPLEADO' | 'CLIENTE';
export type EstatusPersona = 'ACTIVO' | 'INACTIVO' | 'BAJA';

export interface UsuarioSesion {
  idUsuario: number;
  usuario: string;
  nombre: string;
  rol: Rol;
  permisos: string[];
}

export interface Sesion {
  token: string;
  usuario: UsuarioSesion;
  /** ISO 8601 del inicio de sesión anterior (null si es el primero). */
  ultimoInicioSesion: string | null;
  /** Momento (ms epoch) en que vence el token; la sesión de simulación no vence. */
  expiraEn?: number;
  /** true si es el acceso de simulación del front (sin backend). */
  simulada?: boolean;
}

/** Respuesta de BancoMayaAutenticacion: POST /bancoMaya/api/v1/getAccessToken?grant_type=client_credentials */
export interface TokenResponse {
  access_token: string;
  token_type: 'Bearer';
  /** segundos */
  expires_in: number;
  /** Credencial del canal con la que se emitió el token. */
  client_id: string;
  canal: string;
  usuario: UsuarioSesion;
  ultimoInicioSesion: string | null;
}

/** Cuerpo de error de BancoMayaAutenticacion, BancoMayaClientes y BancoMayaUsuarios. */
export interface RespuestaError {
  code: string;
  description: string;
  businessMessage: string;
  /** Mensaje para mostrar al usuario. */
  reasonPhrase: string;
  uri?: string;
  timeStamp: string;
  /** Solo en 400 de validación (BancoMayaClientes): campo -> mensaje, ej. "datosPersonales.codigoPostal". */
  errores?: Record<string, string>;
}

export interface LoginRequest {
  usuario: string; // usuario o correo electrónico
  contrasena: string;
}

export interface Sucursal {
  idSucursal: number;
  nombre: string;
  direccion: string;
  telefono: string | null;
  ciudad: string;
  estado: string;
  codigoPlaza: string;
}

export interface Empleado {
  idEmpleado: number;
  nombre: string;
  apellidoPaterno: string;
  apellidoMaterno: string | null;
  direccion: string | null;
  colonia: string | null;
  ciudad: string | null;
  estado: string | null;
  codigoPostal: string | null;
  telefono: string | null;
  correoElectronico: string | null;
  departamento: string | null;
  estatus: EstatusPersona;
  sucursalId: number;
  sucursalNombre?: string;
  fechaAlta: string;
  fechaBaja: string | null;
}

export type EmpleadoAlta = Omit<Empleado, 'idEmpleado' | 'sucursalNombre' | 'fechaAlta' | 'fechaBaja'>;

export interface FiltroEmpleados {
  nombreCompleto?: string;
  estatus?: EstatusPersona | '';
  sucursalId?: number | null;
  departamento?: string;
}

export interface DatosPersonales {
  nombre: string;
  apellidoPaterno: string;
  apellidoMaterno: string;
  direccion: string;
  colonia: string;
  municipio: string;
  estado: string;
  codigoPostal: string;
  telefono: string;
  correoElectronico: string;
}

export interface DatosInicioSesion {
  usuario: string;
  contrasena: string;
  correoElectronico: string;
}

export interface RegistroClienteRequest {
  datosPersonales: DatosPersonales;
  credenciales: DatosInicioSesion;
}

export interface RegistroClienteResponse {
  idCliente: number;
  idUsuario: number;
}

// ---------- BancoMayaUsuarios ----------

export type EstatusUsuario = 'ACTIVO' | 'INACTIVO' | 'BLOQUEADO';

export interface Usuario {
  idUsuario: number;
  usuario: string;
  nombre: string;
  correoElectronico: string | null;
  rol: Rol;
  estatus: EstatusUsuario;
  idEmpleado: number | null;
  idCliente: number | null;
  ultimoInicioSesion: string | null;
}

export interface PaginaUsuarios {
  usuarios: Usuario[];
  total: number;
  pagina: number;
  tamano: number;
}

export interface FiltroUsuarios {
  texto?: string;
  rol?: Rol | '';
  estatus?: EstatusUsuario | '';
}

/** Empleado o cliente activo que todavía no tiene usuario. */
export interface PersonaSinUsuario {
  id: number;
  nombre: string;
  correoElectronico: string | null;
}

/** El nombre solo se manda para un ADMIN sin empleado; en los demás casos lo toma el backend de la persona. */
export interface CambioUsuario {
  nombre: string | null;
  correoElectronico: string;
  rol: Rol;
  idEmpleado: number | null;
  idCliente: number | null;
}

export interface AltaUsuario extends CambioUsuario {
  usuario: string;
  contrasena: string;
}
