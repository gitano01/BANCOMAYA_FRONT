import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { ErrorCampoComponent } from '../../shared/error-campo.component';
import { IconoComponent } from '../../shared/icono.component';
import { LIMITES, max, requerido } from '../../shared/validadores';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, IconoComponent, ErrorCampoComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class LoginComponent {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly campoUsuario = viewChild<ElementRef<HTMLInputElement>>('campoUsuario');

  protected readonly lim = LIMITES;
  protected readonly cargando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly verContrasena = signal(false);
  protected readonly bloqMayus = signal(false);
  protected readonly avisoRecuperar = signal(false);

  /** Query param ?sesion=expirada (lo pone AuthService al vencer el token). */
  readonly sesion = input<string>();
  protected readonly sesionExpirada = computed(() => this.sesion() === 'expirada');

  protected readonly form = this.fb.group({
    usuario: ['', [requerido, max(LIMITES.login)]],
    contrasena: ['', [requerido, max(LIMITES.contrasenaMax)]],
    mantenerSesion: [true],
  });

  constructor() {
    afterNextRender(() => this.campoUsuario()?.nativeElement.focus());
  }

  /** Aviso de Bloq Mayús mientras se escribe la contraseña. */
  revisarMayus(evento: KeyboardEvent): void {
    if (typeof evento.getModifierState === 'function') {
      this.bloqMayus.set(evento.getModifierState('CapsLock'));
    }
  }

  ingresar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { usuario, contrasena, mantenerSesion } = this.form.getRawValue();
    this.error.set(null);
    this.cargando.set(true);

    // la contraseña se envía tal cual (los espacios pueden ser parte de ella)
    this.auth
      .login({ usuario: usuario.trim(), contrasena }, mantenerSesion)
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: () => this.router.navigate(['/inicio']),
        error: (e: HttpErrorResponse) => {
          this.error.set(mensajeErrorLogin(e.status));
          this.form.controls.contrasena.reset();
        },
      });
  }
}

/** Mensaje para cada respuesta de BancoMayaAutenticacion. */
function mensajeErrorLogin(status: number): string {
  switch (status) {
    case 401:
      return 'Usuario o contraseña incorrectos. Verifica tus datos e inténtalo de nuevo.';
    case 403:
      return 'Tu usuario está inactivo o bloqueado. Acude a tu sucursal o contacta al administrador.';
    case 0:
      return 'No fue posible conectar con el banco. Verifica tu conexión o inténtalo más tarde.';
    default:
      return 'Ocurrió un problema al iniciar sesión. Inténtalo más tarde.';
  }
}
