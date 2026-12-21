import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PaymentMethod, PaymentRecord } from '../models';

@Injectable({
  providedIn: 'root',
})
export class PaymentService {
  private readonly http = inject(HttpClient);

  getAllPayments(): Observable<PaymentRecord[]> {
    return this.http.get<PaymentRecord[]>(`${environment.apiBaseUrl}/payments`);
  }

  getPaymentsForAppointment(appointmentId: string): Observable<PaymentRecord[]> {
    return this.http.get<PaymentRecord[]>(
      `${environment.apiBaseUrl}/payments/appointment/${appointmentId}`,
    );
  }

  recordPayment(params: {
    appointmentId: string;
    amountKes: number;
    method: PaymentMethod;
    reference: string;
    notes?: string;
  }): Observable<PaymentRecord> {
    return this.http.post<PaymentRecord>(`${environment.apiBaseUrl}/payments`, params);
  }
}
