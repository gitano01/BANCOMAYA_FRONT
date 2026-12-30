import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';

/**
 * Agrega el token Bearer y cierra la sesión si el backend responde 401 (token vencido o inválido).
 * - Si la petición ya trae Authorization (la solicitud de token usa Basic) no se toca.
 * - La sesión de simulación no tiene token real: no se envía ni se cierra por 401.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (req.headers.has('Authorization')) return next(req);

  const auth = inject(AuthService);
  const token = auth.simulada() ? null : auth.token();
  const peticion = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(peticion).pipe(
    catchError((err: unknown) => {
      if (err instanceof HttpErrorResponse && err.status === 401 && token) {
        auth.logout('expirada');
      }
      return throwError(() => err);
    }),
  );
};
