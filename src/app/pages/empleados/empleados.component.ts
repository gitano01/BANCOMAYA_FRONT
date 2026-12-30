import { AsyncPipe, formatDate } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, ElementRef, LOCALE_ID, computed, inject, signal, viewChild } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { Empleado, EstatusPersona } from '../../core/models';
import { CatalogosService, EmpleadosService, SucursalesService } from '../../core/services/api.services';
import { ErrorCampoComponent } from '../../shared/error-campo.component';
import { ModalExitoComponent } from '../../shared/modal-exito.component';
import { LIMITES, correo, digitos, max, requerido, seleccionado } from '../../shared/validadores';

type Clave = 'id' | 'nombre' | 'sucursal' | 'departamento' | 'correo' | 'telefono' | 'alta' | 'estatus';

/** Empleado listo para mostrarse, ordenarse y buscarse en la tabla. */
interface Fila {
  id: number;
  nombre: string;
  sucursal: string;
  departamento: string;
  correo: string;
  telefono: string;
  /** ISO 8601: se ordena por este valor. */
  alta: string;
  altaTexto: string;
  estatus: EstatusPersona;
  /** Texto normalizado de las columnas visibles, salvo el estatus. */
  textoBusqueda: string;
}

const POR_PAGINA = 10;

/** Minúsculas y sin acentos, para que "sofia" encuentre "Sofía". */
const normalizar = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

@Component({
  selector: 'app-empleados',
  standalone: true,
  imports: [ReactiveFormsModule, AsyncPipe, ModalExitoComponent, ErrorCampoComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './empleados.component.html',
  styleUrl: './empleados.component.scss',
})
export class EmpleadosComponent {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly empleados = inject(EmpleadosService);
  private readonly catalogos = inject(CatalogosService);
  private readonly locale = inject(LOCALE_ID);

  protected readonly estados$ = this.catalogos.estados$;
  protected readonly departamentos$ = this.catalogos.departamentos$;
  protected readonly sucursales$ = inject(SucursalesService).listar();
  protected readonly estatus = this.catalogos.estatusPersona;

  // ---------- TABLA ----------
  protected readonly columnas: readonly { clave: Clave; titulo: string }[] = [
    { clave: 'id', titulo: '#' },
    { clave: 'nombre', titulo: 'Nombre' },
    { clave: 'sucursal', titulo: 'Sucursal' },
    { clave: 'departamento', titulo: 'Departamento' },
    { clave: 'correo', titulo: 'Correo' },
    { clave: 'telefono', titulo: 'Teléfono' },
    { clave: 'alta', titulo: 'Alta' },
    { clave: 'estatus', titulo: 'Estatus' },
  ];

  protected readonly cargando = signal(false);
  protected readonly errorLista = signal<string | null>(null);
  protected readonly busqueda = signal('');
  protected readonly orden = signal<{ clave: Clave; asc: boolean }>({ clave: 'id', asc: true });
  protected readonly pagina = signal(1);

  private readonly filas = signal<Fila[]>([]);

  protected readonly filasFiltradas = computed(() => {
    const palabras = normalizar(this.busqueda()).split(/\s+/).filter(Boolean);
    const { clave, asc } = this.orden();
    return this.filas()
      .filter((f) =>
        // El estatus se compara por prefijo: "activo" no debe traer a los INACTIVO.
        palabras.every((p) => f.textoBusqueda.includes(p) || f.estatus.toLowerCase().startsWith(p)),
      )
      .sort((a, b) => {
        const x = a[clave];
        const y = b[clave];
        const r = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'es');
        return asc ? r : -r;
      });
  });
  protected readonly totalPaginas = computed(() => Math.max(1, Math.ceil(this.filasFiltradas().length / POR_PAGINA)));
  protected readonly paginaActual = computed(() => Math.min(this.pagina(), this.totalPaginas()));
  protected readonly filasPagina = computed(() => {
    const inicio = (this.paginaActual() - 1) * POR_PAGINA;
    return this.filasFiltradas().slice(inicio, inicio + POR_PAGINA);
  });

  // ---------- ALTA ----------
  private readonly dialogoAlta = viewChild.required<ElementRef<HTMLDialogElement>>('dialogoAlta');
  protected readonly guardando = signal(false);
  protected readonly errorAlta = signal<string | null>(null);
  protected readonly altaExitosa = signal(false);

  protected readonly lim = LIMITES;

  // Obligatorios en BD (empleado): nombre, apellido_paterno, sucursal_id, estatus.
  // Departamento se pide por regla de negocio (catálogo de la pantalla).
  protected readonly formAlta = this.fb.group({
    apellidoPaterno: ['', [requerido, max(LIMITES.apellido)]],
    apellidoMaterno: ['', max(LIMITES.apellido)],
    nombre: ['', [requerido, max(LIMITES.nombre)]],
    direccion: ['', max(LIMITES.direccion)],
    colonia: ['', max(LIMITES.colonia)],
    ciudad: ['', max(LIMITES.ciudad)],
    estado: [''],
    codigoPostal: ['', digitos(LIMITES.codigoPostal)],
    telefono: ['', digitos(LIMITES.telefono)],
    correoElectronico: ['', [correo, max(LIMITES.correo)]],
    departamento: ['', requerido],
    estatus: ['ACTIVO' as EstatusPersona, requerido],
    sucursalId: [0, seleccionado],
  });

  constructor() {
    this.cargar();
  }

  cargar(): void {
    this.errorLista.set(null);
    this.cargando.set(true);
    this.empleados
      .buscar({})
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: (lista) => this.filas.set(lista.map((e) => this.aFila(e))),
        error: () => this.errorLista.set('No fue posible cargar los empleados.'),
      });
  }

  filtrar(evento: Event): void {
    this.busqueda.set((evento.target as HTMLInputElement).value);
    this.pagina.set(1);
  }

  ordenar(clave: Clave): void {
    this.orden.update((o) => ({ clave, asc: o.clave === clave ? !o.asc : true }));
    this.pagina.set(1);
  }

  ariaOrden(clave: Clave): 'ascending' | 'descending' | null {
    const o = this.orden();
    if (o.clave !== clave) return null;
    return o.asc ? 'ascending' : 'descending';
  }

  abrirAlta(): void {
    this.formAlta.reset();
    this.errorAlta.set(null);
    this.dialogoAlta().nativeElement.showModal();
  }

  /** Escape cierra el modal, salvo mientras se está registrando. */
  alCancelar(evento: Event): void {
    if (this.guardando()) evento.preventDefault();
  }

  registrar(): void {
    if (this.formAlta.invalid) {
      this.formAlta.markAllAsTouched();
      return;
    }
    const v = this.formAlta.getRawValue();
    const vacioANull = (s: string) => (s.trim() ? s.trim() : null);

    this.errorAlta.set(null);
    this.guardando.set(true);
    this.empleados
      .alta({
        nombre: v.nombre.trim(),
        apellidoPaterno: v.apellidoPaterno.trim(),
        apellidoMaterno: vacioANull(v.apellidoMaterno),
        direccion: vacioANull(v.direccion),
        colonia: vacioANull(v.colonia),
        ciudad: vacioANull(v.ciudad),
        estado: vacioANull(v.estado),
        codigoPostal: vacioANull(v.codigoPostal),
        telefono: vacioANull(v.telefono),
        correoElectronico: vacioANull(v.correoElectronico),
        departamento: v.departamento,
        estatus: v.estatus,
        sucursalId: v.sucursalId,
      })
      .pipe(finalize(() => this.guardando.set(false)))
      .subscribe({
        next: () => {
          this.dialogoAlta().nativeElement.close();
          this.altaExitosa.set(true);
          this.cargar();
        },
        error: (e: HttpErrorResponse) => this.errorAlta.set(e.error?.mensaje ?? 'No fue posible registrar al empleado.'),
      });
  }

  private aFila(e: Empleado): Fila {
    const fila = {
      id: e.idEmpleado,
      nombre: [e.nombre, e.apellidoPaterno, e.apellidoMaterno].filter(Boolean).join(' '),
      sucursal: e.sucursalNombre ?? '',
      departamento: e.departamento ?? '',
      correo: e.correoElectronico ?? '',
      telefono: e.telefono ?? '',
      alta: e.fechaAlta ?? '',
      altaTexto: e.fechaAlta ? formatDate(e.fechaAlta, 'dd/MM/yyyy', this.locale) : '',
      estatus: e.estatus,
    };
    return {
      ...fila,
      textoBusqueda: normalizar(
        [fila.id, fila.nombre, fila.sucursal, fila.departamento, fila.correo, fila.telefono, fila.altaTexto].join(' '),
      ),
    };
  }
}
