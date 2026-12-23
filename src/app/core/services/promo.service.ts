import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface PromoCode {
  id: string;
  code: string;
  description: string;
  discountType: 'PERCENT' | 'FIXED';
  discountValue: number;
  maxUses?: number | null;
  usedCount: number;
  expiresAt?: string | null;
  active: boolean;
  createdAt: string;
}

export interface SavePromoCodePayload {
  code: string;
  description?: string;
  discountType: 'PERCENT' | 'FIXED';
  discountValue: number;
  maxUses?: number | null;
  expiresAt?: string | null;
  active: boolean;
}

export interface ValidatePromoResult {
  valid: boolean;
  code: string;
  discountType?: string;
  discountValue?: number;
  originalPrice: number;
  discountAmount: number;
  finalPrice: number;
  depositAmount: number;
  message: string;
}

export interface BookingLookupResult {
  id: string;
  bookingReference: string;
  status: string;
  serviceName: string;
  employeeName: string;
  date: string;
  startTime: string;
  endTime: string;
  totalPrice: number;
  discountAmount: number;
  promoCode?: string | null;
  depositAmount: number;
  depositPaid: boolean;
  currency: string;
}

@Injectable({ providedIn: 'root' })
export class PromoService {
  private readonly http = inject(HttpClient);

  getAll(): Observable<PromoCode[]> {
    return this.http.get<PromoCode[]>(`${environment.apiBaseUrl}/promos`);
  }

  create(payload: SavePromoCodePayload): Observable<PromoCode> {
    return this.http.post<PromoCode>(`${environment.apiBaseUrl}/promos`, payload);
  }

  update(id: string, payload: SavePromoCodePayload): Observable<PromoCode> {
    return this.http.put<PromoCode>(`${environment.apiBaseUrl}/promos/${id}`, payload);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${environment.apiBaseUrl}/promos/${id}`);
  }

  validate(code: string, serviceId: string): Observable<ValidatePromoResult> {
    return this.http.post<ValidatePromoResult>(`${environment.apiBaseUrl}/promos/validate`, {
      code,
      serviceId,
    });
  }

  lookupBooking(reference: string, contact: string): Observable<BookingLookupResult> {
    const params = new HttpParams()
      .set('reference', reference.trim())
      .set('contact', contact.trim());
    return this.http.get<BookingLookupResult>(`${environment.apiBaseUrl}/public/bookings/lookup`, {
      params,
    });
  }
}
