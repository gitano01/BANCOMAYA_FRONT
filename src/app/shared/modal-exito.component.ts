import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { IconoComponent } from './icono.component';

/** Modal de confirmación (ej. "REGISTRADO - Su cuenta ha sido creada exitosamente"). */
@Component({
  selector: 'app-modal-exito',
  standalone: true,
  imports: [IconoComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="fondo">
      <div class="modal" role="dialog" aria-modal="true" [attr.aria-label]="titulo()">
        <div class="titulo">
          <app-icono nombre="check-circulo" [tamano]="72" />
          <h2>{{ titulo() }}</h2>
        </div>
        <p>{{ mensaje() }}</p>
        <button type="button" class="btn" (click)="aceptar.emit()" autofocus>Aceptar</button>
      </div>
    </div>
  `,
  styles: `
    .fondo {
      position: fixed; inset: 0; z-index: 100;
      background: rgba(255, 255, 255, 0.55);
      display: grid; place-items: center;
      backdrop-filter: grayscale(0.4);
    }
    .modal {
      width: min(712px, 92vw); padding: 26px 32px 34px;
      background: #fff; border: 2px solid #222; border-radius: 14px;
      text-align: center; box-shadow: 0 10px 40px rgba(0,0,0,.12);
    }
    .titulo { display: flex; align-items: center; justify-content: center; gap: 30px; color: var(--verde); }
    h2 { color: #000; font-size: 2.2rem; font-weight: 700; margin: 0; }
    p { font-size: 2.1rem; max-width: 420px; margin: 22px auto 40px; line-height: 1.2; }
    .btn { min-width: 144px; font-size: 1.2rem; padding: 8px 18px; }
    @media (max-width: 700px), (max-height: 480px) {
      .modal { padding: 20px 20px 24px; max-height: 96vh; overflow-y: auto; }
      .titulo { gap: 14px; }
      h2 { font-size: 1.5rem; }
      p { font-size: 1.25rem; margin: 16px auto 24px; }
    }
  `,
})
export class ModalExitoComponent {
  readonly titulo = input('REGISTRADO');
  readonly mensaje = input.required<string>();
  readonly aceptar = output<void>();
}
