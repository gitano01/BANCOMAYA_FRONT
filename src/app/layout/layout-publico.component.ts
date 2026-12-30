import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { LogoComponent } from '../shared/logo.component';

/** Encabezado verde solo con logo (login, registro). */
@Component({
  selector: 'app-layout-publico',
  standalone: true,
  imports: [RouterOutlet, LogoComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="barra"><div class="barra-contenido"><app-logo /></div></header>
    <main><router-outlet /></main>
  `,
  styleUrl: './layout.scss',
})
export class LayoutPublicoComponent {}
