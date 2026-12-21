import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuditLogEntry, NotificationLog } from '../models';

@Injectable({
  providedIn: 'root',
})
export class NotificationService {
  private readonly http = inject(HttpClient);

  getNotifications(): Observable<NotificationLog[]> {
    return this.http.get<NotificationLog[]>(`${environment.apiBaseUrl}/notifications`);
  }

  markVisibleRead(): Observable<void> {
    return this.http.post<void>(`${environment.apiBaseUrl}/notifications/mark-read`, {});
  }

  sendAppointmentReminder(appointmentId: string): Observable<NotificationLog> {
    return this.http.post<NotificationLog>(
      `${environment.apiBaseUrl}/notifications/reminders/${appointmentId}`,
      {},
    );
  }

  getAuditLogs(): Observable<AuditLogEntry[]> {
    return this.http.get<AuditLogEntry[]>(`${environment.apiBaseUrl}/admin/audit-logs`);
  }
}
