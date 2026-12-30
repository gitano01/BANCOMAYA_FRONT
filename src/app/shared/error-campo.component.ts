import { Component, input } from '@angular/core';
import { AbstractControl } from '@angular/forms';
import { mensajeError } from './validadores';

/**
 * Muestra el mensaje del primer error de un control cuando ya fue tocado.
 * Uso: <app-error-campo [control]="form.controls.nombre" />
 * (Sin OnPush a propósito: se revisa junto con el formulario que lo contiene.)
 */
@Component({
  selector: 'app-error-campo',
  standalone: true,
  template: `
    @if (control().invalid && control().touched) {
      <span class="error" role="alert">{{ mensaje() ?? texto() }}</span>
    }
  `,
  styles: `:host { display: contents; }`,
})
export class ErrorCampoComponent {
  readonly control = input.required<AbstractControl>();
  /** Mensaje fijo opcional (si no, se genera según el error). */
  readonly mensaje = input<string | null>(null);

  protected texto(): string | null {
    return mensajeError(this.control().errors);
  }
}
