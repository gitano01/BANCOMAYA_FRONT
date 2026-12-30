import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-logo',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a class="logo" routerLink="/" aria-label="Banco Maya - inicio">
      <span class="icono" aria-hidden="true"><span class="moneda">$</span></span>
      <span class="texto">Banco Maya</span>
    </a>
  `,
  styles: `
    .logo { display: inline-flex; align-items: center; gap: 8px; text-decoration: none; }
    .icono {
      width: 48px; height: 46px; border-radius: 6px; background: var(--verde);
      display: grid; place-items: center;
    }
    .moneda {
      width: 32px; height: 32px; border-radius: 50%; background: #fff; color: var(--verde);
      display: grid; place-items: center; font: 900 1.45rem/1 'Alfa Slab One', 'Arial Black', serif;
    }
    .texto { font: 1.55rem/1 'Alfa Slab One', 'Arial Black', serif; color: #000; letter-spacing: 0.2px; white-space: nowrap; }
    @media (max-width: 700px) {
      .logo { gap: 2px; }
      .texto { font-size: 1.3rem; }
    }
  `,
})
export class LogoComponent {}
