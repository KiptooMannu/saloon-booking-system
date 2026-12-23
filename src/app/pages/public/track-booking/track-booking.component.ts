import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ChatService } from '../../../core/services/chat.service';
import { BookingLookupResult, PromoService } from '../../../core/services/promo.service';
import { extractApiError } from '../../../core/utils/api-error.utils';
import { formatMoney } from '../../../core/utils/salon-format.utils';
import { PublicHeaderComponent } from '../../../layout/shell/public-header/public-header.component';
import { ChatWidgetComponent } from '../../../shared/components/chat-widget/chat-widget.component';

@Component({
  selector: 'app-track-booking',
  imports: [CommonModule, FormsModule, RouterModule, PublicHeaderComponent, ChatWidgetComponent],
  templateUrl: './track-booking.component.html',
})
export class TrackBookingComponent {
  private readonly promoService = inject(PromoService);
  private readonly chatService = inject(ChatService);

  readonly reference = signal<string>('');
  readonly contact = signal<string>('');
  readonly loading = signal<boolean>(false);
  readonly errorMsg = signal<string>('');
  readonly result = signal<BookingLookupResult | null>(null);

  readonly formatMoney = formatMoney;

  lookup(): void {
    const ref = this.reference().trim();
    const contact = this.contact().trim();
    if (!ref || !contact) {
      this.errorMsg.set('Enter your booking reference and matching email or phone.');
      return;
    }
    this.loading.set(true);
    this.errorMsg.set('');
    this.result.set(null);
    this.promoService.lookupBooking(ref, contact).subscribe({
      next: (data) => {
        this.loading.set(false);
        this.result.set(data);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMsg.set(extractApiError(err, 'Could not find a matching booking.'));
      },
    });
  }

  openBookingChat(ref: string): void {
    this.chatService.openWidgetForBooking(ref);
  }
}
