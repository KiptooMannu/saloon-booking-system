import { Component, inject, OnInit } from '@angular/core';
import { RouterModule } from '@angular/router';
import { PublicPortalService } from './core/services/public-portal.service';
import { ThemeService } from './core/services/theme.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterModule],
  template: `<router-outlet></router-outlet>`,
})
export class AppComponent implements OnInit {
  private readonly themeService = inject(ThemeService);
  private readonly portalService = inject(PublicPortalService);
  title = 'SalonFlow - Salon & Appointment Management Platform';

  ngOnInit(): void {
    const savedDir =
      typeof localStorage !== 'undefined' ? localStorage.getItem('dir') : null;
    if (savedDir === 'rtl') {
      document.documentElement.setAttribute('dir', 'rtl');
    }
    // Touch ThemeService so initial theme is applied at startup
    void this.themeService.isDarkMode();
    // Kick off portal request early so cold-starting backends wake in parallel with route loading
    this.portalService.prefetch();
  }
}
