import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PromoCode, PromoService } from '../../../core/services/promo.service';
import { extractApiError } from '../../../core/utils/api-error.utils';
import { formatMoney } from '../../../core/utils/salon-format.utils';
import { PageBreadcrumbComponent } from '../../../shared/components/common/page-breadcrumb/page-breadcrumb.component';
import { AlertComponent } from '../../../shared/components/ui/alert/alert.component';

@Component({
  selector: 'app-admin-promos',
  imports: [CommonModule, FormsModule, PageBreadcrumbComponent, AlertComponent],
  templateUrl: './admin-promos.component.html',
})
export class AdminPromosComponent implements OnInit {
  private readonly promoService = inject(PromoService);

  readonly promos = signal<PromoCode[]>([]);
  readonly loading = signal<boolean>(true);
  readonly noticeMsg = signal<string>('');
  readonly errorMsg = signal<string>('');

  readonly code = signal<string>('');
  readonly description = signal<string>('');
  readonly discountType = signal<'PERCENT' | 'FIXED'>('PERCENT');
  readonly discountValue = signal<number>(10);
  readonly maxUses = signal<string>('');
  readonly expiresAt = signal<string>('');
  readonly active = signal<boolean>(true);

  readonly formatMoney = formatMoney;

  ngOnInit(): void {
    this.loadPromos();
  }

  loadPromos(): void {
    this.loading.set(true);
    this.promoService.getAll().subscribe({
      next: (list) => {
        this.promos.set(list);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMsg.set(extractApiError(err, 'Unable to load promo codes.'));
      },
    });
  }

  createPromo(): void {
    this.noticeMsg.set('');
    this.errorMsg.set('');
    const c = this.code().trim().toUpperCase();
    if (!c) {
      this.errorMsg.set('Enter a promo code.');
      return;
    }
    this.promoService
      .create({
        code: c,
        description: this.description().trim(),
        discountType: this.discountType(),
        discountValue: Number(this.discountValue()) || 0,
        maxUses: this.maxUses().trim() ? Number(this.maxUses()) : null,
        expiresAt: this.expiresAt().trim() || null,
        active: this.active(),
      })
      .subscribe({
        next: (created) => {
          this.promos.update((list) => [created, ...list]);
          this.code.set('');
          this.description.set('');
          this.maxUses.set('');
          this.expiresAt.set('');
          this.noticeMsg.set(`Promo code ${created.code} created.`);
        },
        error: (err) => this.errorMsg.set(extractApiError(err, 'Could not create promo code.')),
      });
  }

  toggleActive(promo: PromoCode): void {
    this.promoService
      .update(promo.id, {
        code: promo.code,
        description: promo.description,
        discountType: promo.discountType,
        discountValue: promo.discountValue,
        maxUses: promo.maxUses,
        expiresAt: promo.expiresAt,
        active: !promo.active,
      })
      .subscribe({
        next: (updated) => {
          this.promos.update((list) => list.map((p) => (p.id === updated.id ? updated : p)));
          this.noticeMsg.set(`${updated.code} is now ${updated.active ? 'active' : 'paused'}.`);
        },
        error: (err) => this.errorMsg.set(extractApiError(err, 'Could not update promo code.')),
      });
  }

  deletePromo(promo: PromoCode): void {
    this.promoService.delete(promo.id).subscribe({
      next: () => {
        this.promos.update((list) => list.filter((p) => p.id !== promo.id));
        this.noticeMsg.set(`Deleted ${promo.code}.`);
      },
      error: (err) => this.errorMsg.set(extractApiError(err, 'Could not delete promo code.')),
    });
  }
}
