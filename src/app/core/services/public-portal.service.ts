import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  BusinessSettings,
  Customer,
  Employee,
  Review,
  SalonService,
  ServiceCategory,
} from '../models';

export interface PublicPortalPayload {
  settings: BusinessSettings;
  categories: ServiceCategory[];
  services: SalonService[];
  employees: Employee[];
  reviews: Review[];
  reviewCustomers: Customer[];
}

@Injectable({
  providedIn: 'root',
})
export class PublicPortalService {
  private readonly http = inject(HttpClient);

  getPortal(): Observable<PublicPortalPayload> {
    return this.http.get<PublicPortalPayload>(`${environment.apiBaseUrl}/public/portal`);
  }
}
