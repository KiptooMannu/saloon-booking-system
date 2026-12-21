import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Appointment, AppointmentStatus, BookingRequest } from '../models';

@Injectable({
  providedIn: 'root',
})
export class AppointmentService {
  private readonly http = inject(HttpClient);

  getAllAppointments(): Observable<Appointment[]> {
    return this.http.get<Appointment[]>(`${environment.apiBaseUrl}/appointments`);
  }

  getMyAppointments(): Observable<Appointment[]> {
    return this.http.get<Appointment[]>(`${environment.apiBaseUrl}/appointments/my`);
  }

  createAppointment(request: BookingRequest): Observable<Appointment> {
    return this.http.post<Appointment>(`${environment.apiBaseUrl}/appointments`, request);
  }

  updateAppointmentStatus(
    appointmentId: string,
    nextStatus: AppointmentStatus,
    reason?: string,
  ): Observable<Appointment> {
    return this.http.patch<Appointment>(
      `${environment.apiBaseUrl}/appointments/${appointmentId}/status`,
      { status: nextStatus, reason },
    );
  }

  rescheduleAppointment(params: {
    appointmentId: string;
    date: string;
    startTime: string;
    employeeId?: string | 'ANY';
  }): Observable<Appointment> {
    return this.http.patch<Appointment>(
      `${environment.apiBaseUrl}/appointments/${params.appointmentId}/reschedule`,
      {
        date: params.date,
        startTime: params.startTime,
        employeeId: params.employeeId,
      },
    );
  }
}
