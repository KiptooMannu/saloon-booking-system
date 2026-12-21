import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { SalonService, ServiceCategory } from '../models';

export interface SaveServicePayload {
  id?: string;
  name: string;
  description: string;
  categoryId: string;
  priceKes: number;
  durationMinutes: number;
  imageUrl?: string;
  active: boolean;
  assignedEmployeeIds: string[];
}

@Injectable({
  providedIn: 'root',
})
export class ServiceCatalogService {
  private readonly http = inject(HttpClient);

  getCategories(): Observable<ServiceCategory[]> {
    return this.http.get<ServiceCategory[]>(`${environment.apiBaseUrl}/categories`);
  }

  createCategory(name: string, description: string): Observable<ServiceCategory> {
    return this.http.post<ServiceCategory>(`${environment.apiBaseUrl}/categories`, {
      name,
      description,
    });
  }

  getServices(activeOnly = false): Observable<SalonService[]> {
    const params = new HttpParams().set('activeOnly', String(activeOnly));
    return this.http.get<SalonService[]>(`${environment.apiBaseUrl}/services`, { params });
  }

  saveService(payload: SaveServicePayload): Observable<SalonService> {
    if (payload.id) {
      return this.http.put<SalonService>(
        `${environment.apiBaseUrl}/services/${payload.id}`,
        payload,
      );
    }
    return this.http.post<SalonService>(`${environment.apiBaseUrl}/services`, payload);
  }

  toggleServiceActive(serviceId: string): Observable<SalonService> {
    return this.http.patch<SalonService>(
      `${environment.apiBaseUrl}/services/${serviceId}/toggle-active`,
      {},
    );
  }
}
