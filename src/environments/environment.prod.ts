/** Versión desplegada: Nginx reparte estas rutas a cada backend (nginx.conf.template). */
export const environment = {
  authUrl: '/bancoMaya/api/v1/getAccessToken',
  clientesUrl: '/bancoMaya/api/v1/clientes',
  usuariosUrl: '/bancoMaya/api/v1/usuarios',
  /** Sucursales, empleados y catálogos todavía no tienen backend: se simulan. */
  apiUrl: '/api',
  mock: { auth: false, clientes: false, api: true },
  /** El acceso de simulación solo existe en desarrollo. */
  usuarioSimulacion: null as
    | { usuario: string; contrasena: string; nombre: string; rol: 'ADMIN' | 'EMPLEADO' | 'CLIENTE' }
    | null,
};
