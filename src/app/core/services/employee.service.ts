import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Employee, TimeOffPeriod, WorkingHourSlot } from '../models';

export interface SaveEmployeePayload {
  id?: string;
  fullName: string;
  email: string;
  phone: string;
  specialization: string;
  bio: string;
  avatarUrl?: string;
  active: boolean;
  serviceIds: string[];
  initialPassword?: string;
}

@Injectable({
  providedIn: 'root',
})
export class EmployeeService {
  private readonly http = inject(HttpClient);

  getEmployees(activeOnly = false): Observable<Employee[]> {
    const params = new HttpParams().set('activeOnly', String(activeOnly));
    return this.http.get<Employee[]>(`${environment.apiBaseUrl}/employees`, { params });
  }

  saveEmployee(payload: SaveEmployeePayload): Observable<Employee> {
    if (payload.id) {
      return this.http.put<Employee>(
        `${environment.apiBaseUrl}/employees/${payload.id}`,
        payload,
      );
    }
    return this.http.post<Employee>(`${environment.apiBaseUrl}/employees`, payload);
  }

  updateWorkingHours(employeeId: string, workingHours: WorkingHourSlot[]): Observable<Employee> {
    return this.http.put<Employee>(
      `${environment.apiBaseUrl}/employees/${employeeId}/working-hours`,
      workingHours,
    );
  }

  addTimeOff(
    employeeId: string,
    period: Omit<TimeOffPeriod, 'id' | 'employeeId'>,
  ): Observable<TimeOffPeriod> {
    return this.http.post<TimeOffPeriod>(
      `${environment.apiBaseUrl}/employees/${employeeId}/time-off`,
      period,
    );
  }

  removeTimeOff(employeeId: string, timeOffId: string): Observable<void> {
    return this.http.delete<void>(
      `${environment.apiBaseUrl}/employees/${employeeId}/time-off/${timeOffId}`,
    );
  }
}
