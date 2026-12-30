import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, delay, map, of, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { LoginRequest, Rol, Sesion, TokenResponse } from '../models';

const STORAGE_KEY = 'banco-maya.sesion';
const ULTIMO_SIM_KEY = 'banco-maya.simulacion.ultimo-inicio';

/** Por qué terminó la sesión; el login lo muestra como aviso (?sesion=expirada). */
export type MotivoCierre = 'expirada';

/** Base64 de los bytes UTF-8 (btoa solo acepta Latin-1 y truena con acentos o ñ). */
export function base64Utf8(texto: string): string {
  let binario = '';
  new TextEncoder().encode(texto).forEach((b) => (binario += String.fromCharCode(b)));
  return btoa(binario);
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly _sesion = signal<Sesion | null>(this.leerSesionGuardada());
  private temporizadorExpiracion?: ReturnType<typeof setTimeout>;

  readonly sesion = this._sesion.asReadonly();
  readonly autenticado = computed(() => this._sesion() !== null);
  readonly usuario = computed(() => this._sesion()?.usuario ?? null);
  readonly token = computed(() => this._sesion()?.token ?? null);

  readonly simulada = computed(() => this._sesion()?.simulada === true);

  constructor() {
    this.programarExpiracion(this._sesion());
  }

  login(datos: LoginRequest, mantenerSesion: boolean): Observable<Sesion> {
    const peticion$ = this.esAccesoSimulacion(datos)
      ? of(this.crearSesionSimulada()).pipe(delay(450)) // retraso para que se vea como una petición real
      : this.solicitarToken(datos);

    return peticion$.pipe(
      tap((sesion) => {
        this.guardarSesion(sesion, mantenerSesion);
        this._sesion.set(sesion);
        this.programarExpiracion(sesion);
      }),
    );
  }

  /**
   * BancoMayaAutenticacion: POST authUrl?grant_type=client_credentials
   * con Authorization: Basic base64(usuario:contraseña). Acepta usuario o correo.
   */
  private solicitarToken({ usuario, contrasena }: LoginRequest): Observable<Sesion> {
    const headers = new HttpHeaders({
      Authorization: `Basic ${base64Utf8(`${usuario}:${contrasena}`)}`,
      'X-Canal': 'WEB', // con él, el backend toma las credenciales del canal (tabla credencial_canal)
    });
    const params = new HttpParams().set('grant_type', 'client_credentials');

    return this.http.post<TokenResponse>(environment.authUrl, null, { headers, params }).pipe(
      map((r) => ({
        token: r.access_token,
        usuario: r.usuario,
        ultimoInicioSesion: r.ultimoInicioSesion,
        expiraEn: Date.now() + r.expires_in * 1000,
      })),
    );
  }

  /** Acceso de simulación (environment.usuarioSimulacion): se valida aquí, sin backend. */
  private esAccesoSimulacion({ usuario, contrasena }: LoginRequest): boolean {
    const sim = environment.usuarioSimulacion;
    return !!sim && usuario.trim().toLowerCase() === sim.usuario.toLowerCase() && contrasena === sim.contrasena;
  }

  private crearSesionSimulada(): Sesion {
    const sim = environment.usuarioSimulacion!;
    const anterior = localStorage.getItem(ULTIMO_SIM_KEY);
    localStorage.setItem(ULTIMO_SIM_KEY, new Date().toISOString());
    return {
      token: `simulacion-${Date.now()}`,
      simulada: true,
      ultimoInicioSesion: anterior,
      usuario: {
        idUsuario: 0,
        usuario: sim.usuario,
        nombre: sim.nombre,
        rol: sim.rol,
        permisos: ['*'],
      },
    };
  }

  logout(motivo?: MotivoCierre): void {
    clearTimeout(this.temporizadorExpiracion);
    localStorage.removeItem(STORAGE_KEY);
    sessionStorage.removeItem(STORAGE_KEY);
    this._sesion.set(null);
    this.router.navigate(['/login'], motivo ? { queryParams: { sesion: motivo } } : {});
  }

  tieneRol(...roles: Rol[]): boolean {
    const rol = this._sesion()?.usuario.rol;
    return !!rol && roles.includes(rol);
  }

  tienePermiso(permiso: string): boolean {
    const permisos = this._sesion()?.usuario.permisos ?? [];
    return permisos.includes('*') || permisos.includes(permiso);
  }

  /** Cierra la sesión en cuanto vence el token (30 min en BancoMayaAutenticacion). */
  private programarExpiracion(sesion: Sesion | null): void {
    clearTimeout(this.temporizadorExpiracion);
    if (!sesion?.expiraEn) return;
    this.temporizadorExpiracion = setTimeout(
      () => this.logout('expirada'),
      Math.max(sesion.expiraEn - Date.now(), 0),
    );
  }

  /** "Mantener la sesión": localStorage sobrevive al cerrar el navegador; sessionStorage no. */
  private guardarSesion(sesion: Sesion, mantener: boolean): void {
    const destino = mantener ? localStorage : sessionStorage;
    const otro = mantener ? sessionStorage : localStorage;
    otro.removeItem(STORAGE_KEY);
    destino.setItem(STORAGE_KEY, JSON.stringify(sesion));
  }

  private leerSesionGuardada(): Sesion | null {
    const raw = localStorage.getItem(STORAGE_KEY) ?? sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    try {
      const sesion = JSON.parse(raw) as Sesion;
      if (sesion.expiraEn && sesion.expiraEn <= Date.now()) {
        // token vencido mientras el navegador estaba cerrado
        localStorage.removeItem(STORAGE_KEY);
        sessionStorage.removeItem(STORAGE_KEY);
        return null;
      }
      return sesion;
    } catch {
      return null;
    }
  }
}
