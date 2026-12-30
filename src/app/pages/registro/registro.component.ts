import { AsyncPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormGroup,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
} from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { RespuestaError } from '../../core/models';
import { CatalogosService, RegistroService } from '../../core/services/api.services';
import { ErrorCampoComponent } from '../../shared/error-campo.component';
import { IconoComponent } from '../../shared/icono.component';
import { ModalExitoComponent } from '../../shared/modal-exito.component';
import { LIMITES, correo, digitos, formatoUsuario, max, min, recortar, requerido } from '../../shared/validadores';

type Paso = 1 | 2 | 3;

const contrasenasIguales = (grupo: AbstractControl): ValidationErrors | null => {
  const c = grupo.get('contrasena')?.value;
  const conf = grupo.get('confirmacion')?.value;
  return c && conf && c !== conf ? { noCoinciden: true } : null;
};

@Component({
  selector: 'app-registro',
  standalone: true,
  imports: [ReactiveFormsModule, AsyncPipe, IconoComponent, ModalExitoComponent, ErrorCampoComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './registro.component.html',
  styleUrl: './registro.component.scss',
})
export class RegistroComponent {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly router = inject(Router);
  private readonly registro = inject(RegistroService);
  protected readonly estados$ = inject(CatalogosService).estados$;

  protected readonly pasos = [
    { numero: 1 as Paso, titulo: 'Datos personales' },
    { numero: 2 as Paso, titulo: 'Datos de inicio de sesión' },
    { numero: 3 as Paso, titulo: 'Confirmación' },
  ];

  protected readonly paso = signal<Paso>(1);
  protected readonly enviando = signal(false);
  protected readonly registrado = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly verContrasena = signal(false);
  protected readonly verConfirmacion = signal(false);

  protected readonly lim = LIMITES;

  // Obligatorios en BD (cliente): nombre, apellido_paterno.
  // El resto se pide obligatorio por regla de negocio (datos de contacto / domicilio del cliente).
  protected readonly datosPersonales = this.fb.group({
    nombre: ['', [requerido, max(LIMITES.nombre)]],
    apellidoPaterno: ['', [requerido, max(LIMITES.apellido)]],
    apellidoMaterno: ['', max(LIMITES.apellido)],
    direccion: ['', [requerido, max(LIMITES.direccion)]],
    colonia: ['', [requerido, max(LIMITES.colonia)]],
    municipio: ['', [requerido, max(LIMITES.municipio)]],
    estado: ['', requerido],
    codigoPostal: ['', [requerido, digitos(LIMITES.codigoPostal)]],
    telefono: ['', [requerido, digitos(LIMITES.telefono)]],
    correoElectronico: ['', [requerido, correo, max(LIMITES.correo)]],
  });

  // Obligatorios en BD (usuario): usuario, contrasena. El correo se pide para recuperar la cuenta.
  protected readonly credenciales = this.fb.group(
    {
      usuario: ['', [requerido, min(LIMITES.usuarioMin), max(LIMITES.usuarioMax), formatoUsuario]],
      contrasena: ['', [requerido, min(LIMITES.contrasenaMin), max(LIMITES.contrasenaMax)]],
      confirmacion: ['', requerido],
      correoElectronico: ['', [requerido, correo, max(LIMITES.correo)]],
    },
    { validators: contrasenasIguales },
  );

  /**
   * Valores que el backend rechazó (ej. usuario o correo ya en uso), por ruta "grupo.campo".
   * Un validador los compara: el campo sigue marcado aunque el paso se vuelva a dibujar
   * y se limpia en cuanto el usuario cambia el valor.
   */
  private readonly rechazados = new Map<string, { valor: string; mensaje: string }>();

  constructor() {
    for (const grupo of ['datosPersonales', 'credenciales'] as const) {
      for (const [campo, control] of Object.entries((this[grupo] as FormGroup).controls)) {
        control.addValidators(this.rechazadoPorServidor(`${grupo}.${campo}`));
      }
    }
  }

  private rechazadoPorServidor(ruta: string): ValidatorFn {
    return (control) => {
      const rechazo = this.rechazados.get(ruta);
      return rechazo && String(control.value ?? '').trim() === rechazo.valor ? { servidor: rechazo.mensaje } : null;
    };
  }

  /** Progreso de la línea entre el paso n y n+1: 0, 50 o 100 %. */
  progresoLinea(n: number): number {
    const actual = this.paso();
    if (actual > n) return 100;
    if (actual === n) return 50;
    return 0;
  }

  invalido(grupo: 'datosPersonales' | 'credenciales', campo: string): boolean {
    const c = (this[grupo] as AbstractControl).get(campo);
    return !!c && c.invalid && c.touched;
  }

  siguiente(): void {
    if (this.paso() === 1) {
      if (this.datosPersonales.invalid) return this.datosPersonales.markAllAsTouched();
      const correo = this.credenciales.controls.correoElectronico;
      if (!correo.value) correo.setValue(this.datosPersonales.controls.correoElectronico.value);
      this.paso.set(2);
    } else if (this.paso() === 2) {
      if (this.credenciales.invalid) return this.credenciales.markAllAsTouched();
      this.paso.set(3);
    }
  }

  atras(): void {
    if (this.paso() > 1) this.paso.set((this.paso() - 1) as Paso);
  }

  corregir(paso: Paso): void {
    this.error.set(null);
    this.paso.set(paso);
  }

  cancelar(): void {
    this.router.navigate(['/login']);
  }

  finalizar(): void {
    if (this.datosPersonales.invalid || this.credenciales.invalid) return;
    const { confirmacion: _omit, contrasena, ...resto } = this.credenciales.getRawValue();
    // se recortan espacios de todo menos la contraseña
    const credenciales = { ...recortar(resto), contrasena };
    this.error.set(null);
    this.enviando.set(true);

    this.registro
      .registrarCliente({ datosPersonales: recortar(this.datosPersonales.getRawValue()), credenciales })
      .pipe(finalize(() => this.enviando.set(false)))
      .subscribe({
        next: () => this.registrado.set(true),
        error: (e: HttpErrorResponse) => this.mostrarErrorServidor(e),
      });
  }

  aceptarRegistro(): void {
    this.router.navigate(['/login']);
  }

  /**
   * Error de BancoMayaClientes. En 400/409 el cuerpo trae "errores" por campo ("credenciales.usuario", ...):
   * se marcan esos campos (ver rechazados) y se indica en qué paso corregir.
   */
  private mostrarErrorServidor(e: HttpErrorResponse): void {
    const cuerpo = e.error as Partial<RespuestaError> | null;
    if (e.status === 0) {
      this.error.set('No fue posible conectar con el banco. Verifica tu conexión o inténtalo más tarde.');
      return;
    }
    if ((e.status !== 400 && e.status !== 409) || !cuerpo?.reasonPhrase) {
      this.error.set('No fue posible completar el registro. Inténtalo más tarde.');
      return;
    }

    let pasoACorregir: Paso | null = null;
    for (const [ruta, mensaje] of Object.entries(cuerpo.errores ?? {})) {
      const [grupo, campo] = ruta.split('.');
      const control = grupo === 'datosPersonales' || grupo === 'credenciales' ? (this[grupo] as AbstractControl).get(campo) : null;
      if (!control) continue;
      this.rechazados.set(ruta, { valor: String(control.value ?? '').trim(), mensaje });
      control.updateValueAndValidity();
      control.markAsTouched();
      pasoACorregir ??= grupo === 'datosPersonales' ? 1 : 2;
    }
    const titulo = this.pasos.find((p) => p.numero === pasoACorregir)?.titulo;
    this.error.set(titulo ? `${cuerpo.reasonPhrase} Corrígelo en "${titulo}".` : cuerpo.reasonPhrase);
  }
}

