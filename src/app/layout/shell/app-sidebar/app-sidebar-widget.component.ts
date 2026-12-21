import { Component, inject } from '@angular/core';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-sidebar-widget',
  imports: [RouterModule],
  template: `
    <div class="mb-4">
      <div class="mx-auto rounded-2xl border border-brand-100 bg-brand-25 px-4 py-4 text-center dark:border-brand-500/20 dark:bg-brand-500/10">
        <h3 class="mb-1.5 text-sm font-semibold text-gray-900 dark:text-white">
          Public Booking Portal
        </h3>
        <p class="mb-3.5 text-xs text-gray-600 dark:text-gray-300">
          Preview how clients discover services and book appointments online.
        </p>
        <a
          routerLink="/book-portal"
          class="flex items-center justify-center rounded-lg bg-brand-500 px-3 py-2.5 text-xs font-medium text-white transition-colors hover:bg-brand-600"
        >
          Open Booking Portal
        </a>
      </div>
    </div>
  `,
})
export class SidebarWidgetComponent {
  protected readonly authService = inject(AuthService);
}
