import { CommonModule } from '@angular/common';
import {
  Component,
  computed,
  ElementRef,
  HostListener,
  inject,
  OnDestroy,
  OnInit,
  signal,
} from '@angular/core';
import { RouterModule } from '@angular/router';
import { Subscription } from 'rxjs';
import { NotificationLog } from '../../../core/models';
import { AuthService } from '../../../core/services/auth.service';
import { DropdownService } from '../../../core/services/dropdown.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ButtonComponent } from '../../../shared/components/ui/button/button.component';
import { DropdownComponent } from '../../../shared/components/ui/dropdown/dropdown.component';

@Component({
  selector: 'app-notification-dropdown',
  imports: [ButtonComponent, CommonModule, RouterModule, DropdownComponent],
  templateUrl: './notification-dropdown.component.html',
})
export class NotificationDropdownComponent implements OnInit, OnDestroy {
  private readonly elementRef = inject(ElementRef);
  private readonly dropdownService = inject(DropdownService);
  private readonly notificationService = inject(NotificationService);
  private readonly authService = inject(AuthService);

  readonly dropdownId = 'notification-dropdown';
  isOpen = false;
  private sub?: Subscription;

  readonly recentNotifications = signal<NotificationLog[]>([]);
  readonly unreadCount = computed(
    () => this.recentNotifications().filter((n) => !n.isRead).length,
  );
  readonly allLink = computed(() =>
    this.authService.currentRole() === 'ADMIN'
      ? '/admin/notifications'
      : '/customer/appointments',
  );

  ngOnInit(): void {
    this.loadNotifications();
    this.sub = this.dropdownService.activeDropdown$.subscribe((activeId) => {
      this.isOpen = activeId === this.dropdownId;
      if (this.isOpen) {
        this.loadNotifications();
      }
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  toggleDropdown(event?: Event): void {
    event?.stopPropagation();
    this.dropdownService.toggle(this.dropdownId);
    if (this.isOpen && this.unreadCount() > 0) {
      this.notificationService.markVisibleRead().subscribe({
        next: () =>
          this.recentNotifications.update((list) =>
            list.map((n) => ({ ...n, isRead: true })),
          ),
        error: () => {},
      });
    }
  }

  closeDropdown(): void {
    this.dropdownService.close(this.dropdownId);
  }

  private loadNotifications(): void {
    if (!this.authService.isAuthenticated()) {
      this.recentNotifications.set([]);
      return;
    }
    this.notificationService.getNotifications().subscribe({
      next: (list) => this.recentNotifications.set(list.slice(0, 6)),
      error: () => {},
    });
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (this.isOpen && !this.elementRef.nativeElement.contains(event.target)) {
      this.closeDropdown();
    }
  }
}
