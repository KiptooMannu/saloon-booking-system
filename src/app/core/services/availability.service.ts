import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { TimeSlotOption } from '../models';

@Injectable({
  providedIn: 'root',
})
export class AvailabilityService {
  private readonly http = inject(HttpClient);

  getAvailableSlots(params: {
    serviceId: string;
    date: string;
    employeeId?: string | 'ANY';
    excludeAppointmentId?: string;
  }): Observable<{ date: string; slots: TimeSlotOption[]; unavailableReason?: string }> {
    let httpParams = new HttpParams()
      .set('serviceId', params.serviceId)
      .set('date', params.date);
    if (params.employeeId && params.employeeId !== 'ANY') {
      httpParams = httpParams.set('employeeId', params.employeeId);
    }
    if (params.excludeAppointmentId) {
      httpParams = httpParams.set('excludeAppointmentId', params.excludeAppointmentId);
    }
    return this.http.get<{ date: string; slots: TimeSlotOption[]; unavailableReason?: string }>(
      `${environment.apiBaseUrl}/availability`,
      { params: httpParams },
    );
  }
}
