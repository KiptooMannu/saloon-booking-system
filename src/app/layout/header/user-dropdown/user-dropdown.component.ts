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
import { AuthService } from '../../../core/services/auth.service';
import { DropdownService } from '../../../core/services/dropdown.service';
import {
  getAvatarTone,
  getInitials,
  resolveAssetUrl,
} from '../../../core/utils/asset-url.utils';
import { ButtonComponent } from '../../../shared/components/ui/button/button.component';
import { DropdownComponent } from '../../../shared/components/ui/dropdown/dropdown.component';

@Component({
  selector: 'app-user-dropdown',
  imports: [ButtonComponent, CommonModule, RouterModule, DropdownComponent],
  templateUrl: './user-dropdown.component.html',
})
export class UserDropdownComponent implements OnInit, OnDestroy {
  private readonly elementRef = inject(ElementRef);
  private readonly dropdownService = inject(DropdownService);
  private readonly authService = inject(AuthService);

  readonly dropdownId = 'user-dropdown';
  readonly user = this.authService.currentUser;
  readonly avatarFailed = signal<boolean>(false);
  readonly getInitials = getInitials;
  readonly getAvatarTone = getAvatarTone;
  readonly avatarSrc = computed(() => {
    const raw = (this.user()?.avatarUrl ?? '').trim();
    if (!raw || this.avatarFailed()) return '';
    return resolveAssetUrl(raw, '');
  });
  readonly roleLabel = computed(() => {
    const role = this.user()?.role;
    if (role === 'ADMIN') return 'Administrator';
    if (role === 'EMPLOYEE') return 'Service Provider';
    return 'Customer';
  });

  readonly profileRoute = computed(() =>
    this.user()?.role === 'CUSTOMER' ? '/customer/profile' : null,
  );

  isOpen = false;
  isRtl = false;
  private sub = new Subscription();

  ngOnInit(): void {
    const savedDir =
      typeof localStorage !== 'undefined' ? localStorage.getItem('dir') : null;
    this.isRtl =
      savedDir === 'rtl' || document.documentElement.getAttribute('dir') === 'rtl';
    document.documentElement.setAttribute('dir', this.isRtl ? 'rtl' : 'ltr');

    this.sub.add(
      this.dropdownService.activeDropdown$.subscribe((activeId) => {
        this.isOpen = activeId === this.dropdownId;
      }),
    );
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
  }

  toggleDropdown(event?: Event): void {
    event?.stopPropagation();
    this.dropdownService.toggle(this.dropdownId);
  }

  closeDropdown(): void {
    this.dropdownService.close(this.dropdownId);
  }

  toggleDirection(): void {
    this.isRtl = !this.isRtl;
    const dir = this.isRtl ? 'rtl' : 'ltr';
    document.documentElement.setAttribute('dir', dir);
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('dir', dir);
    }
  }

  signOut(): void {
    this.closeDropdown();
    this.authService.logout('/signin');
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (this.isOpen && !this.elementRef.nativeElement.contains(event.target)) {
      this.closeDropdown();
    }
  }
}
