export const environment = {
  /** Backend de autenticación (proyecto BancoMayaAutenticacion, Spring Boot, puerto 8080). */
  authUrl: 'http://localhost:8080/bancoMaya/api/v1/getAccessToken',
  /** Backend de clientes (proyecto BancoMayaClientes, Spring Boot, puerto 8081). */
  clientesUrl: 'http://localhost:8081/bancoMaya/api/v1/clientes',
  /** Backend de usuarios (proyecto BancoMayaUsuarios, Spring Boot, puerto 8082). */
  usuariosUrl: 'http://localhost:8082/bancoMaya/api/v1/usuarios',
  /** URL base de los módulos que todavía no tienen backend (sucursales, empleados, catálogos). */
  apiUrl: 'http://localhost:8080/api',
  /**
   * Qué responde el backend simulado en memoria (src/app/core/mock/mock-backend.interceptor.ts):
   *  auth:     true  -> el login lo simula el front (sin levantar BancoMayaAutenticacion).
   *            false -> el login va a authUrl y valida contra la BD banco_maya.
   *  clientes: true  -> el registro ("Registrarse") lo simula el front.
   *            false -> va a clientesUrl y crea el cliente y su usuario en la BD banco_maya.
   *  api:      true  -> sucursales, empleados y catálogos se simulan.
   */
  mock: {
    auth: false,
    clientes: false,
    api: true,
  },
  /** Acceso sin backend, solo para maquetar. Desactivado: todos los usuarios, incluido lobus, entran por BancoMayaAutenticacion. */
  usuarioSimulacion: null as
    | { usuario: string; contrasena: string; nombre: string; rol: 'ADMIN' | 'EMPLEADO' | 'CLIENTE' }
    | null,
};
