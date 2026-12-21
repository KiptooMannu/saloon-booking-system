import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { BusinessSettings } from '../models';

@Injectable({
  providedIn: 'root',
})
export class SettingsService {
  private readonly http = inject(HttpClient);

  getSettings(): Observable<BusinessSettings> {
    return this.http.get<BusinessSettings>(`${environment.apiBaseUrl}/settings`);
  }

  saveSettings(next: BusinessSettings): Observable<BusinessSettings> {
    return this.http.put<BusinessSettings>(`${environment.apiBaseUrl}/settings`, next);
  }
}
