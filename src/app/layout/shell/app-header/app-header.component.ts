import { CommonModule } from '@angular/common';
import {
  AfterViewInit,
  Component,
  ElementRef,
  inject,
  OnDestroy,
  ViewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { SidebarService } from '../../../core/services/sidebar.service';
import { ThemeToggleButtonComponent } from '../../../shared/components/common/theme-toggle/theme-toggle-button.component';
import { ButtonComponent } from '../../../shared/components/ui/button/button.component';
import { InputDirective } from '../../../shared/components/ui/input/input.directive';
import { NotificationDropdownComponent } from '../../header/notification-dropdown/notification-dropdown.component';
import { UserDropdownComponent } from '../../header/user-dropdown/user-dropdown.component';

@Component({
  selector: 'app-header',
  imports: [
    InputDirective,
    ButtonComponent,
    CommonModule,
    FormsModule,
    RouterModule,
    ThemeToggleButtonComponent,
    NotificationDropdownComponent,
    UserDropdownComponent,
  ],
  templateUrl: './app-header.component.html',
})
export class AppHeaderComponent implements AfterViewInit, OnDestroy {
  readonly sidebarService = inject(SidebarService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  isApplicationMenuOpen = false;
  searchQuery = '';
  readonly isMobileOpen$ = this.sidebarService.isMobileOpen$;

  @ViewChild('searchInput') searchInput!: ElementRef<HTMLInputElement>;

  handleToggle(): void {
    if (window.innerWidth >= 1280) {
      this.sidebarService.toggleExpanded();
    } else {
      this.sidebarService.toggleMobileOpen();
    }
  }

  toggleApplicationMenu(): void {
    this.isApplicationMenuOpen = !this.isApplicationMenuOpen;
  }

  submitQuickSearch(): void {
    const q = this.searchQuery.trim().toLowerCase();
    if (!q) return;
    const role = this.authService.currentRole();
    if (role === 'ADMIN') {
      if (q.includes('cal') || q.includes('book') || q.includes('walk')) {
        this.router.navigate(['/admin/calendar']);
      } else if (q.includes('serv')) {
        this.router.navigate(['/admin/services']);
      } else if (q.includes('emp') || q.includes('staff')) {
        this.router.navigate(['/admin/employees']);
      } else if (q.includes('cust') || q.includes('crm')) {
        this.router.navigate(['/admin/customers']);
      } else if (q.includes('pay') || q.includes('mpesa')) {
        this.router.navigate(['/admin/payments']);
      } else if (q.includes('rep')) {
        this.router.navigate(['/admin/reports']);
      } else if (q.includes('set')) {
        this.router.navigate(['/admin/settings']);
      } else {
        this.router.navigate(['/admin/dashboard']);
      }
    } else if (role === 'EMPLOYEE') {
      this.router.navigate(['/employee/schedule']);
    } else {
      this.router.navigate(['/customer/appointments']);
    }
  }

  ngAfterViewInit(): void {
    document.addEventListener('keydown', this.handleKeyDown);
  }

  ngOnDestroy(): void {
    document.removeEventListener('keydown', this.handleKeyDown);
  }

  handleKeyDown = (event: KeyboardEvent) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      this.searchInput?.nativeElement.focus();
    }
  };
}
