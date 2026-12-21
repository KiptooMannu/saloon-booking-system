import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Review } from '../../../core/models';
import { ReviewService } from '../../../core/services/review.service';
import { SalonFlowStoreService } from '../../../core/services/salon-flow-store.service';
import { PageBreadcrumbComponent } from '../../../shared/components/common/page-breadcrumb/page-breadcrumb.component';
import { AlertComponent } from '../../../shared/components/ui/alert/alert.component';
import { BadgeComponent } from '../../../shared/components/ui/badge/badge.component';
import { ButtonComponent } from '../../../shared/components/ui/button/button.component';

@Component({
  selector: 'app-admin-reviews',
  imports: [
    CommonModule,
    FormsModule,
    PageBreadcrumbComponent,
    BadgeComponent,
    ButtonComponent,
    AlertComponent,
  ],
  template: `
    <app-page-breadcrumb pageTitle="Reviews & Customer Feedback" />

    @if (noticeMsg()) {
      <div class="mb-5">
        <app-alert variant="success" title="Published" [message]="noticeMsg()" />
      </div>
    }

    <div class="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03]">
      <div class="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 pb-4 dark:border-gray-800">
        <div>
          <h2 class="text-lg font-semibold text-gray-900 dark:text-white">
            Client Feedback ({{ filteredReviews().length }})
          </h2>
          <p class="text-xs text-gray-500 dark:text-gray-400">
            Average rating: {{ averageRating() }} / 5 across completed appointments.
          </p>
        </div>

        <select
          [ngModel]="minRating()"
          (ngModelChange)="minRating.set(+$event)"
          class="h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
        >
          <option [value]="0">All Ratings</option>
          <option [value]="5">5 Stars</option>
          <option [value]="4">4+ Stars</option>
          <option [value]="3">3+ Stars</option>
        </select>
      </div>

      <div class="mt-5 space-y-4">
        @for (rev of filteredReviews(); track rev.id) {
          <div class="rounded-2xl border border-gray-200 p-5 dark:border-gray-800">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p class="text-sm font-semibold text-gray-900 dark:text-white">
                  {{ getCustomerName(rev.customerId) }} · {{ getServiceName(rev.serviceId) }}
                </p>
                <p class="text-xs text-gray-500 dark:text-gray-400">
                  Specialist: {{ getEmployeeName(rev.employeeId) }} · {{ rev.createdAt | date: 'mediumDate' }}
                </p>
              </div>
              <app-badge color="warning" size="sm">{{ rev.rating }} / 5 ★</app-badge>
            </div>

            <p class="mt-3 text-sm text-gray-700 dark:text-gray-300">"{{ rev.comment }}"</p>

            @if (rev.adminResponse) {
              <div class="mt-3 rounded-xl bg-gray-50 p-3 text-xs text-gray-700 dark:bg-gray-950 dark:text-gray-300">
                <span class="font-semibold">Admin Reply:</span> {{ rev.adminResponse }}
              </div>
            }

            <div class="mt-4 flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                [ngModel]="replyDrafts()[rev.id] || ''"
                (ngModelChange)="updateDraft(rev.id, $event)"
                placeholder="Write a response to this review..."
                class="h-10 flex-1 rounded-lg border border-gray-300 bg-transparent px-3 text-sm dark:border-gray-700 dark:text-white"
              />
              <button
                app-button
                size="sm"
                type="button"
                [disabled]="!(replyDrafts()[rev.id] || '').trim()"
                (click)="submitReply(rev)"
              >
                {{ rev.adminResponse ? 'Update Reply' : 'Post Reply' }}
              </button>
            </div>
          </div>
        } @empty {
          <p class="py-10 text-center text-sm text-gray-500 dark:text-gray-400">
            No reviews match the selected rating filter.
          </p>
        }
      </div>
    </div>
  `,
})
export class AdminReviewsComponent {
  private readonly store = inject(SalonFlowStoreService);
  private readonly reviewService = inject(ReviewService);

  readonly minRating = signal<number>(0);
  readonly replyDrafts = signal<Record<string, string>>({});
  readonly noticeMsg = signal<string>('');

  readonly filteredReviews = computed(() =>
    [...this.store.reviews()]
      .filter((r) => r.rating >= this.minRating())
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  );

  readonly averageRating = computed(() => {
    const list = this.store.reviews();
    if (list.length === 0) return '0.0';
    return (list.reduce((s, r) => s + r.rating, 0) / list.length).toFixed(1);
  });

  updateDraft(reviewId: string, text: string): void {
    this.replyDrafts.set({ ...this.replyDrafts(), [reviewId]: text });
  }

  submitReply(review: Review): void {
    const text = (this.replyDrafts()[review.id] || '').trim();
    if (!text) return;
    this.reviewService.respondToReview(review.id, text).subscribe(() => {
      this.updateDraft(review.id, '');
      this.noticeMsg.set('Reply published to customer feedback.');
    });
  }

  getCustomerName(id: string): string {
    return this.store.customers().find((c) => c.id === id)?.fullName ?? 'Client';
  }

  getServiceName(id: string): string {
    return this.store.services().find((s) => s.id === id)?.name ?? 'Service';
  }

  getEmployeeName(id: string): string {
    return this.store.employees().find((e) => e.id === id)?.fullName ?? 'Specialist';
  }
}
