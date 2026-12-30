import { Routes } from '@angular/router';
import { authGuard, invitadoGuard, rolGuard } from './core/auth/auth.guards';
import { LayoutPrivadoComponent } from './layout/layout-privado.component';
import { LayoutPublicoComponent } from './layout/layout-publico.component';

const enConstruccion = () =>
  import('./pages/en-construccion/en-construccion.component').then((m) => m.EnConstruccionComponent);

export const routes: Routes = [
  // Raíz -> inicio (si no hay sesión, authGuard manda a /login)
  { path: '', pathMatch: 'full', redirectTo: 'inicio' },

  // ---------- Público ----------
  {
    path: '',
    component: LayoutPublicoComponent,
    canActivate: [invitadoGuard],
    children: [
      { path: 'login', title: 'Iniciar sesión | Banco Maya', loadComponent: () => import('./pages/login/login.component').then((m) => m.LoginComponent) },
      { path: 'registro', title: 'Registro | Banco Maya', loadComponent: () => import('./pages/registro/registro.component').then((m) => m.RegistroComponent) },
    ],
  },

  // ---------- Privado ----------
  {
    path: '',
    component: LayoutPrivadoComponent,
    canActivate: [authGuard],
    children: [
      { path: 'inicio', title: 'Inicio | Banco Maya', loadComponent: () => import('./pages/inicio/inicio.component').then((m) => m.InicioComponent) },
      {
        path: 'empleados',
        title: 'Empleados | Banco Maya',
        canActivate: [rolGuard('ADMIN')],
        loadComponent: () => import('./pages/empleados/empleados.component').then((m) => m.EmpleadosComponent),
      },
      { path: 'sucursales', title: 'Sucursales | Banco Maya', canActivate: [rolGuard('ADMIN')], loadComponent: enConstruccion, data: { titulo: 'SUCURSALES' } },
      { path: 'inventario-tarjetas', title: 'Inventario de tarjetas | Banco Maya', canActivate: [rolGuard('ADMIN', 'EMPLEADO')], loadComponent: enConstruccion, data: { titulo: 'INVENTARIO DE TARJETAS' } },
      { path: 'usuarios', title: 'Usuarios | Banco Maya', canActivate: [rolGuard('ADMIN')], loadComponent: () => import('./pages/usuarios/usuarios.component').then((m) => m.UsuariosComponent) },
      { path: 'reportes', title: 'Reportes | Banco Maya', canActivate: [rolGuard('ADMIN', 'EMPLEADO')], loadComponent: enConstruccion, data: { titulo: 'REPORTES' } },
      { path: 'roles-permisos', title: 'Roles y permisos | Banco Maya', canActivate: [rolGuard('ADMIN')], loadComponent: enConstruccion, data: { titulo: 'ROLES Y PERMISOS' } },
    ],
  },

  { path: '**', redirectTo: 'inicio' },
];
