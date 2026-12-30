import { AbstractControl, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';

/**
 * Límites tomados de las columnas de la BD banco_maya.
 * Si cambia la BD, se cambia aquí y todos los formularios se ajustan.
 */
export const LIMITES = {
  nombre: 80, // cliente/empleado.nombre VARCHAR(80)
  apellido: 80, // apellido_paterno / apellido_materno VARCHAR(80)
  direccion: 200, // VARCHAR(200)
  colonia: 100, // VARCHAR(100)
  municipio: 100, // cliente.municipio VARCHAR(100)
  ciudad: 100, // empleado.ciudad VARCHAR(100)
  correo: 150, // correo_electronico VARCHAR(150)
  usuarioMin: 4,
  usuarioMax: 50, // usuario.usuario VARCHAR(50)
  contrasenaMin: 8,
  contrasenaMax: 72, // bcrypt solo usa los primeros 72 bytes
  login: 150, // usuario o correo
  telefono: 10, // regla de negocio (columna VARCHAR(20))
  codigoPostal: 5, // regla de negocio (columna VARCHAR(10))
} as const;

/** Obligatorio que además rechaza texto formado solo por espacios. */
export const requerido: ValidatorFn = (c: AbstractControl): ValidationErrors | null => {
  const v = c.value;
  if (v === null || v === undefined) return { required: true };
  if (typeof v === 'string' && v.trim() === '') return { required: true };
  return null;
};

/** Correo con dominio y extensión (Validators.email acepta "a@b"). */
export const correo: ValidatorFn = (c: AbstractControl): ValidationErrors | null => {
  const v = (c.value ?? '').toString().trim();
  if (!v) return null;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? null : { email: true };
};

/** Exactamente n dígitos (vacío se permite; combinar con `requerido` si es obligatorio). */
export const digitos =
  (n: number): ValidatorFn =>
  (c: AbstractControl): ValidationErrors | null => {
    const v = (c.value ?? '').toString();
    if (!v) return null;
    return new RegExp(`^\\d{${n}}$`).test(v) ? null : { digitos: { requeridos: n } };
  };

/** Nombre de usuario: letras, números, punto o guion bajo. */
export const formatoUsuario: ValidatorFn = (c: AbstractControl): ValidationErrors | null => {
  const v = (c.value ?? '').toString();
  if (!v) return null;
  return /^[a-zA-Z0-9._]+$/.test(v) ? null : { formatoUsuario: true };
};

/** Select con id numérico: 0 / null = sin seleccionar. */
export const seleccionado: ValidatorFn = (c: AbstractControl): ValidationErrors | null =>
  c.value ? null : { required: true };

export const max = Validators.maxLength;
export const min = Validators.minLength;

/** Mensaje para el primer error del control. */
export function mensajeError(errores: ValidationErrors | null): string | null {
  if (!errores) return null;
  // mensaje que mandó el backend para este campo (ej. "El nombre de usuario ya está en uso")
  if (typeof errores['servidor'] === 'string') return errores['servidor'];
  if (errores['required']) return 'Campo obligatorio';
  if (errores['maxlength']) return `Máximo ${errores['maxlength'].requiredLength} caracteres`;
  if (errores['minlength']) return `Mínimo ${errores['minlength'].requiredLength} caracteres`;
  if (errores['email']) return 'Correo electrónico no válido';
  if (errores['digitos']) return `Debe tener ${errores['digitos'].requeridos} dígitos`;
  if (errores['formatoUsuario']) return 'Solo letras, números, punto o guion bajo';
  return 'Valor no válido';
}

/** Recorta espacios de todos los strings de un objeto antes de enviarlo. */
export function recortar<T extends object>(obj: T): T {
  return Object.fromEntries(
    Object.entries(obj).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v]),
  ) as T;
}
