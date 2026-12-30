import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

/** Módulos que aún no tienen diseño en el mockup. El título llega por data de la ruta. */
@Component({
  selector: 'app-en-construccion',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="contenedor">
      <h1>{{ titulo() }}</h1>
      <div class="tarjeta aviso">
        <p>Este módulo aún no tiene diseño. Se construirá cuando esté listo el mockup.</p>
        <a class="btn" routerLink="/inicio">Volver al inicio</a>
      </div>
    </section>
  `,
  styles: `
    h1 { text-align: center; font-weight: 500; font-size: 2.6rem; margin: 24px 0 40px; }
    .aviso { max-width: 640px; margin: 0 auto; text-align: center; }
    .btn { display: inline-block; text-decoration: none; margin-top: 12px; }
    @media (max-width: 700px) { h1 { font-size: 1.7rem; margin: 20px 0 24px; } }
  `,
})
export class EnConstruccionComponent {
  readonly titulo = input<string>('');
}
