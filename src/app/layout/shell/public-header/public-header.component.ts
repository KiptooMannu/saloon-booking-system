import { CommonModule } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ThemeToggleButtonComponent } from '../../../shared/components/common/theme-toggle/theme-toggle-button.component';

@Component({
  selector: 'app-public-header',
  imports: [CommonModule, RouterModule, ThemeToggleButtonComponent],
  template: `
    <header class="sticky top-0 z-40 border-b border-gray-200 bg-white/95 backdrop-blur-sm dark:border-gray-800 dark:bg-gray-900/95">
      <div class="mx-auto flex max-w-(--breakpoint-2xl) items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <a routerLink="/book-portal" class="flex items-center gap-2.5">
          <img
            class="dark:hidden"
            src="images/logo/salonflow-logo.svg"
            alt="SalonFlow"
            width="154"
            height="34"
          />
          <img
            class="hidden dark:block"
            src="images/logo/salonflow-logo-dark.svg"
            alt="SalonFlow"
            width="154"
            height="34"
          />
        </a>

        <nav class="hidden items-center gap-6 text-sm font-medium text-gray-600 md:flex dark:text-gray-300">
          <a routerLink="/book-portal" class="hover:text-brand-500 transition-colors">Home</a>
          <a routerLink="/book-portal" fragment="services" class="hover:text-brand-500 transition-colors">Services</a>
          <a routerLink="/book-portal" fragment="team" class="hover:text-brand-500 transition-colors">Team</a>
          <a routerLink="/book" class="hover:text-brand-500 transition-colors">Book Appointment</a>
          <a routerLink="/track" class="hover:text-brand-500 transition-colors">Track Booking</a>
        </nav>

        <div class="flex items-center gap-2.5">
          <app-theme-toggle-button />

          @if (currentUser(); as user) {
            <a
              [routerLink]="portalRoute()"
              class="inline-flex h-10 items-center whitespace-nowrap rounded-[10px] border border-gray-300 bg-white px-3.5 text-xs font-medium text-gray-700 hover:bg-gray-50 sm:px-4 sm:text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700/60"
            >
              {{ user.fullName.split(' ')[0] }} Portal
            </a>
          } @else {
            <a
              routerLink="/signin"
              class="inline-flex h-10 items-center whitespace-nowrap rounded-[10px] border border-gray-300 bg-white px-3.5 text-xs font-medium text-gray-700 hover:bg-gray-50 sm:px-4 sm:text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700/60"
            >
              Sign In
            </a>
          }

          <a
            routerLink="/book"
            class="inline-flex h-10 items-center whitespace-nowrap rounded-[10px] bg-brand-500 px-3.5 text-xs font-medium text-white shadow-theme-xs hover:bg-brand-600 transition-colors sm:px-4 sm:text-sm"
          >
            Book Now
          </a>
        </div>
      </div>
    </header>
  `,
})
export class PublicHeaderComponent {
  private readonly authService = inject(AuthService);

  readonly currentUser = this.authService.currentUser;
  readonly portalRoute = computed(() =>
    this.authService.getDefaultRouteForRole(this.authService.currentRole()),
  );
}
