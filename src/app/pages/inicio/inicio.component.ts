import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { Rol } from '../../core/models';
import { IconoComponent, NombreIcono } from '../../shared/icono.component';

interface Modulo {
  titulo: string;
  icono: NombreIcono;
  ruta: string;
  roles: Rol[];
}

export const MODULOS: Modulo[] = [
  { titulo: 'EMPLEADOS', icono: 'maletin', ruta: '/empleados', roles: ['ADMIN'] },
  { titulo: 'SUCURSALES', icono: 'edificio', ruta: '/sucursales', roles: ['ADMIN'] },
  { titulo: 'INVENTARIO TARJETAS', icono: 'tarjeta', ruta: '/inventario-tarjetas', roles: ['ADMIN', 'EMPLEADO'] },
  { titulo: 'USUARIOS', icono: 'usuarios', ruta: '/usuarios', roles: ['ADMIN'] },
  { titulo: 'REPORTES', icono: 'documento', ruta: '/reportes', roles: ['ADMIN', 'EMPLEADO'] },
  { titulo: 'ROLES Y PERMISOS', icono: 'llave', ruta: '/roles-permisos', roles: ['ADMIN'] },
];

@Component({
  selector: 'app-inicio',
  standalone: true,
  imports: [RouterLink, IconoComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (modulos().length) {
      <nav class="mosaico" aria-label="Módulos">
        @for (m of modulos(); track m.ruta) {
          <a class="modulo" [routerLink]="m.ruta">
            <app-icono [nombre]="m.icono" [tamano]="120" />
            <span>{{ m.titulo }}</span>
          </a>
        }
      </nav>
    } @else {
      <p class="sin-modulos">
        El menú para clientes aún no está diseñado. Aquí irán: activar tarjeta, depósito / retiro,
        transferencias, bloqueo y cancelación de tarjeta y solicitud de apertura de cuenta.
      </p>
    }
  `,
  styles: `
    .mosaico {
      max-width: 1006px; margin: 120px auto 0; padding: 0 16px;
      display: grid; grid-template-columns: repeat(3, 236px); justify-content: space-between; row-gap: 58px;
    }
    .modulo {
      height: 236px; border: 2.5px solid var(--verde-claro); border-radius: 12px;
      display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 26px;
      text-decoration: none; color: #000; font-weight: 700; font-size: 1.05rem; text-align: center;
      letter-spacing: 0.3px; transition: background 0.15s, color 0.15s, border-color 0.15s;
    }
    .modulo app-icono { color: var(--verde-claro); transition: color 0.15s; }
    .modulo span { max-width: 140px; line-height: 1.2; }
    .modulo:hover, .modulo:focus-visible {
      background: var(--verde); border-color: var(--verde); color: #fff; font-size: 1.3rem; outline: none;
    }
    .modulo:hover app-icono, .modulo:focus-visible app-icono { color: #fff; }
    .sin-modulos { max-width: 640px; margin: 120px auto; text-align: center; font-size: 1.1rem; }
    @media (max-width: 860px) {
      .mosaico { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 24px; margin-top: 40px; }
      .sin-modulos { margin: 40px auto; padding: 0 16px; }
    }
    /* laptop de 15": las dos filas caben sin desplazarse */
    @media (min-width: 861px) and (max-height: 800px) {
      .mosaico { margin-top: 32px; row-gap: 28px; }
      .modulo { height: 200px; gap: 16px; }
      .modulo ::ng-deep svg { width: 96px; height: 96px; }
    }
    @media (max-width: 700px) {
      .mosaico { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; margin-top: 28px; }
      .modulo { height: 150px; gap: 12px; font-size: 0.95rem; }
      .modulo:hover, .modulo:focus-visible { font-size: 0.95rem; }
      .modulo ::ng-deep svg { width: 64px; height: 64px; }
    }
  `,
})
export class InicioComponent {
  private readonly auth = inject(AuthService);
  protected readonly modulos = computed(() => {
    const rol = this.auth.usuario()?.rol;
    return rol ? MODULOS.filter((m) => m.roles.includes(rol)) : [];
  });
}
