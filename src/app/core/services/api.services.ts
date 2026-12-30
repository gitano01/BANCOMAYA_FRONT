import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AltaUsuario,
  CambioUsuario,
  Empleado,
  EmpleadoAlta,
  EstatusUsuario,
  FiltroEmpleados,
  FiltroUsuarios,
  PaginaUsuarios,
  PersonaSinUsuario,
  RegistroClienteRequest,
  RegistroClienteResponse,
  Sucursal,
  Usuario,
} from '../models';

const API = environment.apiUrl;

@Injectable({ providedIn: 'root' })
export class CatalogosService {
  private readonly http = inject(HttpClient);

  readonly estados$ = this.http.get<string[]>(`${API}/catalogos/estados`).pipe(shareReplay(1));
  readonly departamentos$ = this.http.get<string[]>(`${API}/catalogos/departamentos`).pipe(shareReplay(1));
  readonly estatusPersona = ['ACTIVO', 'INACTIVO', 'BAJA'] as const;
}

@Injectable({ providedIn: 'root' })
export class SucursalesService {
  private readonly http = inject(HttpClient);

  listar(): Observable<Sucursal[]> {
    return this.http.get<Sucursal[]>(`${API}/sucursales`);
  }
}

@Injectable({ providedIn: 'root' })
export class EmpleadosService {
  private readonly http = inject(HttpClient);

  buscar(filtro: FiltroEmpleados): Observable<Empleado[]> {
    let params = new HttpParams();
    if (filtro.nombreCompleto?.trim()) params = params.set('nombre', filtro.nombreCompleto.trim());
    if (filtro.estatus) params = params.set('estatus', filtro.estatus);
    if (filtro.sucursalId) params = params.set('sucursalId', filtro.sucursalId);
    if (filtro.departamento) params = params.set('departamento', filtro.departamento);
    return this.http.get<Empleado[]>(`${API}/empleados`, { params });
  }

  alta(empleado: EmpleadoAlta): Observable<Empleado> {
    return this.http.post<Empleado>(`${API}/empleados`, empleado);
  }
}

/** BancoMayaClientes: POST {clientesUrl}/registro (público, sin token). */
@Injectable({ providedIn: 'root' })
export class RegistroService {
  private readonly http = inject(HttpClient);

  registrarCliente(datos: RegistroClienteRequest): Observable<RegistroClienteResponse> {
    return this.http.post<RegistroClienteResponse>(`${environment.clientesUrl}/registro`, datos);
  }
}

/** BancoMayaUsuarios (solo ADMIN). */
@Injectable({ providedIn: 'root' })
export class UsuariosService {
  private readonly http = inject(HttpClient);
  private readonly url = environment.usuariosUrl;

  buscar(filtro: FiltroUsuarios, pagina: number, tamano: number): Observable<PaginaUsuarios> {
    let params = new HttpParams().set('pagina', pagina).set('tamano', tamano);
    if (filtro.texto?.trim()) params = params.set('texto', filtro.texto.trim());
    if (filtro.rol) params = params.set('rol', filtro.rol);
    if (filtro.estatus) params = params.set('estatus', filtro.estatus);
    return this.http.get<PaginaUsuarios>(this.url, { params });
  }

  personasSinUsuario(rol: 'EMPLEADO' | 'CLIENTE'): Observable<PersonaSinUsuario[]> {
    return this.http.get<PersonaSinUsuario[]>(`${this.url}/personas-sin-usuario`, { params: { rol } });
  }

  alta(datos: AltaUsuario): Observable<Usuario> {
    return this.http.post<Usuario>(this.url, datos);
  }

  modificar(idUsuario: number, datos: CambioUsuario): Observable<Usuario> {
    return this.http.put<Usuario>(`${this.url}/${idUsuario}`, datos);
  }

  cambiarEstatus(idUsuario: number, estatus: EstatusUsuario): Observable<Usuario> {
    return this.http.patch<Usuario>(`${this.url}/${idUsuario}/estatus`, { estatus });
  }

  cambiarContrasena(idUsuario: number, contrasena: string): Observable<void> {
    return this.http.put<void>(`${this.url}/${idUsuario}/contrasena`, { contrasena });
  }
}
