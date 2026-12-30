import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormGroup, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Observable, Subject, Subscription, debounceTime, finalize } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { EstatusUsuario, FiltroUsuarios, PaginaUsuarios, PersonaSinUsuario, RespuestaError, Rol, Usuario } from '../../core/models';
import { UsuariosService } from '../../core/services/api.services';
import { ErrorCampoComponent } from '../../shared/error-campo.component';
import { ModalExitoComponent } from '../../shared/modal-exito.component';
import { LIMITES, correo, formatoUsuario, max, min, requerido } from '../../shared/validadores';

/** Gestión de usuarios (BancoMayaUsuarios). El mismo formulario sirve para el alta y para modificar. */
@Component({
  selector: 'app-usuarios',
  standalone: true,
  imports: [ReactiveFormsModule, DatePipe, ModalExitoComponent, ErrorCampoComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './usuarios.component.html',
  styleUrls: ['../empleados/empleados.component.scss', './usuarios.component.scss'],
})
export class UsuariosComponent {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly servicio = inject(UsuariosService);
  private readonly auth = inject(AuthService);

  protected readonly lim = LIMITES;
  protected readonly roles: Rol[] = ['ADMIN', 'EMPLEADO', 'CLIENTE'];
  protected readonly estatus: EstatusUsuario[] = ['ACTIVO', 'INACTIVO', 'BLOQUEADO'];
  protected readonly tamano = 10;

  protected readonly exito = signal<{ titulo: string; mensaje: string } | null>(null);
  /** La sesión de simulación no tiene token: el backend la rechazaría. */
  protected readonly simulada = this.auth.simulada;

  // ---------- ALTA / MODIFICAR ----------
  private readonly dialogoFormulario = viewChild.required<ElementRef<HTMLDialogElement>>('dialogoFormulario');
  protected readonly editando = signal<Usuario | null>(null);
  protected readonly guardando = signal(false);
  protected readonly errorFormulario = signal<string | null>(null);
  protected readonly personas = signal<PersonaSinUsuario[]>([]);
  protected readonly cargandoPersonas = signal(false);
  protected readonly rol = signal<Rol>('EMPLEADO');
  private cargaPersonas?: Subscription;

  protected readonly form = this.fb.group({
    rol: ['EMPLEADO' as Rol, requerido],
    idPersona: [0],
    nombre: ['', max(250)],
    usuario: ['', [requerido, min(LIMITES.usuarioMin), max(LIMITES.usuarioMax), formatoUsuario]],
    correoElectronico: ['', [requerido, correo, max(LIMITES.correo)]],
    contrasena: ['', [requerido, min(LIMITES.contrasenaMin), max(LIMITES.contrasenaMax)]],
  });

  // ---------- TABLA ----------
  protected readonly buscando = signal(false);
  protected readonly resultados = signal<PaginaUsuarios | null>(null);
  protected readonly errorConsulta = signal<string | null>(null);
  protected readonly paginas = computed(() => Math.max(1, Math.ceil((this.resultados()?.total ?? 0) / this.tamano)));
  protected readonly filtro = signal<FiltroUsuarios>({ texto: '', rol: '', estatus: '' });
  protected readonly hayFiltro = computed(() => {
    const f = this.filtro();
    return !!(f.texto?.trim() || f.rol || f.estatus);
  });
  /** Espera a que se deje de escribir: la búsqueda la hace el backend. */
  private readonly escritura = new Subject<void>();
  private consulta?: Subscription;

  // ---------- CONTRASEÑA ----------
  private readonly dialogoContrasena = viewChild.required<ElementRef<HTMLDialogElement>>('dialogoContrasena');
  /** Usuario al que se le está escribiendo una contraseña nueva. */
  protected readonly cambiandoContrasena = signal<Usuario | null>(null);
  protected readonly errorContrasena = signal<string | null>(null);

  protected readonly formContrasena = this.fb.group({
    contrasena: ['', [requerido, min(LIMITES.contrasenaMin), max(LIMITES.contrasenaMax)]],
  });

  constructor() {
    this.form.controls.rol.valueChanges.pipe(takeUntilDestroyed()).subscribe((rol) => this.alCambiarRol(rol));
    this.form.controls.idPersona.valueChanges.pipe(takeUntilDestroyed()).subscribe((id) => this.alElegirPersona(id));
    this.escritura.pipe(debounceTime(300), takeUntilDestroyed()).subscribe(() => this.irA(0));
    if (!this.simulada()) this.irA(0);
  }

  protected esPropio(u: Usuario): boolean {
    return u.idUsuario === this.auth.usuario()?.idUsuario;
  }

  // ---------- ALTA / MODIFICAR ----------

  nuevo(): void {
    this.editando.set(null);
    this.errorFormulario.set(null);
    this.form.enable({ emitEvent: false });
    this.form.reset(); // dispara alCambiarRol, que carga los empleados
    this.dialogoFormulario().nativeElement.showModal();
  }

  editar(u: Usuario): void {
    this.editando.set(u);
    this.errorFormulario.set(null);
    this.form.enable({ emitEvent: false });
    this.form.reset({ rol: u.rol, nombre: u.nombre, usuario: u.usuario, correoElectronico: u.correoElectronico ?? '' });
    this.form.controls.idPersona.setValue(u.idEmpleado ?? u.idCliente ?? 0, { emitEvent: false });
    this.form.controls.usuario.disable({ emitEvent: false });
    this.form.controls.contrasena.disable({ emitEvent: false });
    if (this.esPropio(u)) this.form.controls.rol.disable({ emitEvent: false });
    this.dialogoFormulario().nativeElement.showModal();
  }

  /** Escape cierra el modal, salvo mientras se está guardando. */
  alCancelar(evento: Event): void {
    if (this.guardando()) evento.preventDefault();
  }

  guardar(): void {
    const v = this.form.getRawValue();
    if (v.rol !== 'ADMIN' && !v.idPersona) this.form.controls.idPersona.setErrors({ required: true });
    if (v.rol === 'ADMIN' && !v.idPersona && !v.nombre.trim()) this.form.controls.nombre.setErrors({ required: true });
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const datos = {
      nombre: v.nombre.trim() || null,
      correoElectronico: v.correoElectronico.trim(),
      rol: v.rol,
      idEmpleado: v.rol !== 'CLIENTE' ? v.idPersona || null : null,
      idCliente: v.rol === 'CLIENTE' ? v.idPersona || null : null,
    };
    const actual = this.editando();
    const peticion$: Observable<Usuario> = actual
      ? this.servicio.modificar(actual.idUsuario, datos)
      : this.servicio.alta({ ...datos, usuario: v.usuario.trim(), contrasena: v.contrasena });

    this.errorFormulario.set(null);
    this.guardando.set(true);
    peticion$.pipe(finalize(() => this.guardando.set(false))).subscribe({
      next: (u) => {
        this.exito.set(
          actual
            ? { titulo: 'ACTUALIZADO', mensaje: `El usuario ${u.usuario} ha sido actualizado` }
            : { titulo: 'REGISTRADO', mensaje: `El usuario ${u.usuario} ha sido registrado exitosamente` },
        );
        this.dialogoFormulario().nativeElement.close();
        this.irA(this.resultados()?.pagina ?? 0);
      },
      error: (e: HttpErrorResponse) => this.errorFormulario.set(this.marcarErrores(e, this.form)),
    });
  }

  private alCambiarRol(rol: Rol): void {
    this.rol.set(rol);
    this.form.controls.idPersona.setValue(0, { emitEvent: false });
    this.form.controls.nombre.setErrors(null);
    this.personas.set([]);
    this.cargaPersonas?.unsubscribe();

    // Al modificar, la persona que ya tiene no viene en la lista de disponibles: se agrega
    const u = this.editando();
    const ligada = u && (rol === 'CLIENTE' ? u.idCliente : u.idEmpleado);
    const propia: PersonaSinUsuario[] = u && ligada ? [{ id: ligada, nombre: u.nombre, correoElectronico: null }] : [];

    this.cargandoPersonas.set(true);
    this.cargaPersonas = this.servicio
      .personasSinUsuario(rol === 'CLIENTE' ? 'CLIENTE' : 'EMPLEADO')
      .pipe(finalize(() => this.cargandoPersonas.set(false)))
      .subscribe({
        next: (lista) => this.personas.set([...propia, ...lista]),
        error: (e: HttpErrorResponse) => this.errorFormulario.set(this.mensaje(e, 'No fue posible cargar la lista de personas.')),
      });
    this.personas.set(propia);
    if (ligada) this.form.controls.idPersona.setValue(ligada, { emitEvent: false });
  }

  /** Propone el correo de la persona si todavía no se escribió uno. */
  private alElegirPersona(id: number): void {
    this.form.controls.nombre.setErrors(null);
    const persona = this.personas().find((p) => p.id === id);
    const c = this.form.controls.correoElectronico;
    if (persona?.correoElectronico && !c.value.trim()) c.setValue(persona.correoElectronico);
  }

  // ---------- TABLA ----------

  escribir(evento: Event): void {
    const texto = (evento.target as HTMLInputElement).value;
    this.filtro.update((f) => ({ ...f, texto }));
    this.escritura.next();
  }

  filtrar(campo: 'rol' | 'estatus', evento: Event): void {
    const valor = (evento.target as HTMLSelectElement).value;
    this.filtro.update((f) => ({ ...f, [campo]: valor }));
    this.irA(0);
  }

  irA(pagina: number): void {
    this.consulta?.unsubscribe(); // una respuesta atrasada no debe pisar a la nueva
    this.errorConsulta.set(null);
    this.buscando.set(true);
    this.consulta = this.servicio.buscar(this.filtro(), pagina, this.tamano).subscribe({
      next: (r) => {
        // La última página pudo quedar vacía después de un cambio
        if (!r.usuarios.length && pagina > 0) {
          this.irA(Math.max(0, Math.ceil(r.total / this.tamano) - 1));
          return;
        }
        this.resultados.set(r);
        this.buscando.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.errorConsulta.set(this.mensaje(e, 'No fue posible cargar los usuarios.'));
        this.buscando.set(false);
      },
    });
  }

  cambiarEstatus(u: Usuario, evento: Event): void {
    const lista = evento.target as HTMLSelectElement;
    this.errorConsulta.set(null);
    this.servicio.cambiarEstatus(u.idUsuario, lista.value as EstatusUsuario).subscribe({
      next: (nuevo) =>
        this.resultados.update((r) => r && { ...r, usuarios: r.usuarios.map((x) => (x.idUsuario === nuevo.idUsuario ? nuevo : x)) }),
      error: (e: HttpErrorResponse) => {
        lista.value = u.estatus;
        this.errorConsulta.set(this.mensaje(e, 'No fue posible cambiar el estatus.'));
      },
    });
  }

  abrirContrasena(u: Usuario): void {
    this.formContrasena.reset();
    this.errorContrasena.set(null);
    this.cambiandoContrasena.set(u);
    this.dialogoContrasena().nativeElement.showModal();
  }

  guardarContrasena(): void {
    const u = this.cambiandoContrasena();
    if (!u) return;
    if (this.formContrasena.invalid) {
      this.formContrasena.markAllAsTouched();
      return;
    }
    this.errorContrasena.set(null);
    this.guardando.set(true);
    this.servicio
      .cambiarContrasena(u.idUsuario, this.formContrasena.getRawValue().contrasena)
      .pipe(finalize(() => this.guardando.set(false)))
      .subscribe({
        next: () => {
          this.dialogoContrasena().nativeElement.close();
          this.formContrasena.reset();
          this.exito.set({ titulo: 'ACTUALIZADO', mensaje: `La contraseña de ${u.usuario} ha sido cambiada` });
        },
        error: (e: HttpErrorResponse) => this.errorContrasena.set(this.marcarErrores(e, this.formContrasena)),
      });
  }

  // ---------- errores ----------

  private mensaje(e: HttpErrorResponse, porDefecto: string): string {
    return (e.error as RespuestaError | null)?.reasonPhrase ?? porDefecto;
  }

  /** Marca en rojo los campos que rechazó el backend y regresa el mensaje general. */
  private marcarErrores(e: HttpErrorResponse, form: FormGroup): string {
    const errores = (e.error as RespuestaError | null)?.errores ?? {};
    for (const [campo, texto] of Object.entries(errores)) {
      const control = form.get(campo === 'idEmpleado' || campo === 'idCliente' ? 'idPersona' : campo);
      control?.setErrors({ servidor: texto });
      control?.markAsTouched();
    }
    return this.mensaje(e, 'No fue posible guardar los cambios.');
  }
}
