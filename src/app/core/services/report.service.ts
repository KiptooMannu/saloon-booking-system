import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { DashboardSummary, ReportSummary } from '../models';

@Injectable({
  providedIn: 'root',
})
export class ReportService {
  private readonly http = inject(HttpClient);

  getDashboardSummary(): Observable<DashboardSummary> {
    return this.http.get<DashboardSummary>(`${environment.apiBaseUrl}/admin/dashboard`);
  }

  getReportsSummary(): Observable<ReportSummary> {
    return this.http.get<ReportSummary>(`${environment.apiBaseUrl}/admin/reports`);
  }
}
