import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Customer } from '../models';

@Injectable({
  providedIn: 'root',
})
export class CustomerService {
  private readonly http = inject(HttpClient);

  createWalkInCustomer(payload: {
    fullName: string;
    phone: string;
    email?: string;
    avatarUrl?: string;
    internalNotes?: string;
  }): Observable<Customer> {
    return this.http.post<Customer>(`${environment.apiBaseUrl}/customers/walk-in`, payload);
  }

  getCustomers(): Observable<Customer[]> {
    return this.http.get<Customer[]>(`${environment.apiBaseUrl}/customers`);
  }

  getMyCustomerProfile(): Observable<Customer> {
    return this.http.get<Customer>(`${environment.apiBaseUrl}/customers/me`);
  }

  getCustomerById(customerId: string): Observable<Customer> {
    return this.http.get<Customer>(`${environment.apiBaseUrl}/customers/${customerId}`);
  }

  updateCustomerNotes(
    customerId: string,
    patch: { preferences: string; internalNotes: string; preferredEmployeeId?: string },
  ): Observable<Customer> {
    return this.http.patch<Customer>(
      `${environment.apiBaseUrl}/customers/${customerId}/notes`,
      patch,
    );
  }
}
