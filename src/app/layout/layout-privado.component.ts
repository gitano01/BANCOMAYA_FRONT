import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth/auth.service';
import { LogoComponent } from '../shared/logo.component';

/** Encabezado con "Cerrar Sesión", bienvenida y último inicio de sesión. */
@Component({
  selector: 'app-layout-privado',
  standalone: true,
  imports: [RouterOutlet, LogoComponent, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="barra">
      <div class="barra-contenido">
        <app-logo />
        <button type="button" class="cerrar" (click)="auth.logout()">Cerrar Sesión</button>
      </div>
    </header>

    <div class="info-sesion">
      @if (auth.simulada()) {
        <span class="modo-simulacion" title="Sesión local del front: no usa el backend">MODO SIMULACIÓN</span>
      }
      <div>
        <span>BIENVENIDO:</span>
        <span>{{ auth.usuario()?.nombre }}</span>
      </div>
      <div>
        <span>ULT. INICIO DE SESIÓN:</span>
        <span>
          @if (auth.sesion()?.ultimoInicioSesion; as ultimo) {
            {{ ultimo | date: 'yyyy-MM-dd HH:mm:ss' }}
          } @else {
            Primer inicio
          }
        </span>
      </div>
    </div>

    <main><router-outlet /></main>
  `,
  styleUrl: './layout.scss',
})
export class LayoutPrivadoComponent {
  protected readonly auth = inject(AuthService);
}
