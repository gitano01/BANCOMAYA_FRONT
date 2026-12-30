import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type NombreIcono =
  | 'maletin'
  | 'edificio'
  | 'tarjeta'
  | 'usuarios'
  | 'documento'
  | 'llave'
  | 'ojo'
  | 'ojo-cerrado'
  | 'check-circulo'
  | 'persona'
  | 'candado'
  | 'alerta'
  | 'escudo'
  | 'rayo';

/** Iconos SVG en línea (sin dependencias externas). Usan currentColor. */
@Component({
  selector: 'app-icono',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', style: 'display:inline-flex' },
  template: `
    <svg [attr.width]="tamano()" [attr.height]="tamano()" viewBox="0 0 24 24" fill="currentColor">
      @switch (nombre()) {
        @case ('maletin') {
          <path d="M9 3h6a2 2 0 0 1 2 2v1h3a2 2 0 0 1 2 2v3H2V8a2 2 0 0 1 2-2h3V5a2 2 0 0 1 2-2Zm0 2v1h6V5H9Z" />
          <path d="M2 12.5h8V14a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1v-1.5h8V19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6.5Z" />
        }
        @case ('edificio') {
          <path fill-rule="evenodd" d="M3 3a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v19H9v-3H8v3H4a1 1 0 0 1-1-1V3Zm3 2h1v1H6V5Zm3 0h1v1H9V5Zm3 0h-1v1h1V5ZM6 8h1v1H6V8Zm3 0h1v1H9V8Zm3 0h-1v1h1V8ZM6 11h1v1H6v-1Zm3 0h1v1H9v-1Zm3 0h-1v1h1v-1ZM6 14h1v1H6v-1Zm3 0h1v1H9v-1Zm3 0h-1v1h1v-1Z" />
          <path fill-rule="evenodd" d="M15 9h5a1 1 0 0 1 1 1v12h-6V9Zm2 3h1v1h-1v-1Zm2 0h1v1h-1v-1Zm-2 3h1v1h-1v-1Zm2 0h1v1h-1v-1Zm-2 3h1v1h-1v-1Zm2 0h1v1h-1v-1Z" />
        }
        @case ('tarjeta') {
          <path fill-rule="evenodd" d="M4 4h16a2.5 2.5 0 0 1 2.5 2.5V8h-21V6.5A2.5 2.5 0 0 1 4 4Zm-2.5 6h21v7.5A2.5 2.5 0 0 1 20 20H4a2.5 2.5 0 0 1-2.5-2.5V10ZM5 14a1 1 0 0 0-1 1v.5a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1V15a1 1 0 0 0-1-1H5Z" />
        }
        @case ('usuarios') {
          <circle cx="7.5" cy="8.5" r="3" /><circle cx="15.5" cy="7" r="3.8" />
          <path d="M1.5 18.5c0-3 2.7-5 6-5 1.1 0 2.1.2 3 .6-1.4 1.1-2.3 2.6-2.5 4.4H1.5Z" />
          <path d="M9.5 19.5c0-3.4 2.8-6 6-6s6 2.6 6 6V20h-12v-.5Z" />
        }
        @case ('documento') {
          <path d="M14 2v5a2 2 0 0 0 2 2h5v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9Zm-7 12v1.5h10V14H7Zm0 3.5V19h10v-1.5H7ZM16 2.5 20.5 7H16V2.5Z" />
        }
        @case ('llave') {
          <path fill-rule="evenodd" d="M15.5 2a6.5 6.5 0 0 1 0 13c-.8 0-1.5-.1-2.2-.4l-1.3 1.4-1.2-.1-.6 1.5-1.4-.1-.5 1.6-1.3.2L5 21.5c-.4.4-1 .4-1.4 0l-1.1-1.1a1 1 0 0 1 0-1.4L9.4 11A6.5 6.5 0 0 1 15.5 2Zm1.5 3a1.75 1.75 0 1 0 0 3.5A1.75 1.75 0 0 0 17 5Z" />
        }
        @case ('ojo') {
          <path fill="none" stroke="currentColor" stroke-width="1.8" d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12Z" />
          <circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.8" />
        }
        @case ('ojo-cerrado') {
          <path fill="none" stroke="currentColor" stroke-width="1.8" d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12Z" />
          <circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.8" />
          <path stroke="currentColor" stroke-width="1.8" d="M3 3l18 18" />
        }
        @case ('check-circulo') {
          <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="2.2" />
          <path fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M7 12.5l3.2 3.2L17 9" />
        }
        @case ('persona') {
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7H4Z" />
        }
        @case ('candado') {
          <path fill-rule="evenodd" d="M7 10V7a5 5 0 0 1 10 0v3h1a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h1Zm2 0h6V7a3 3 0 0 0-6 0v3Zm3 4a1.5 1.5 0 0 0-1 2.6V18h2v-1.4a1.5 1.5 0 0 0-1-2.6Z" />
        }
        @case ('alerta') {
          <path fill-rule="evenodd" d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm-1 5h2v7h-2V7Zm0 9h2v2h-2v-2Z" />
        }
        @case ('escudo') {
          <path fill-rule="evenodd" d="M12 2 4 5v6c0 5 3.4 9.3 8 11 4.6-1.7 8-6 8-11V5l-8-3Zm-1.2 13.6-3.4-3.4 1.4-1.4 2 2 4.4-4.4 1.4 1.4-5.8 5.8Z" />
        }
        @case ('rayo') {
          <path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z" />
        }
      }
    </svg>
  `,
})
export class IconoComponent {
  readonly nombre = input.required<NombreIcono>();
  readonly tamano = input<number>(24);
}
