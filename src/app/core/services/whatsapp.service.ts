import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface OpenWaStatus {
  configured: boolean;
  baseUrlConfigured: boolean;
  apiKeyConfigured: boolean;
  sessionIdConfigured: boolean;
  adminPhone: string;
  gateway: string;
}

export interface WhatsAppSendResult {
  sent: boolean;
  message: string;
}

@Injectable({ providedIn: 'root' })
export class WhatsAppService {
  private readonly http = inject(HttpClient);

  getStatus(): Observable<OpenWaStatus> {
    return this.http.get<OpenWaStatus>(`${environment.apiBaseUrl}/whatsapp/status`);
  }

  sendTest(phone?: string): Observable<WhatsAppSendResult> {
    return this.http.post<WhatsAppSendResult>(`${environment.apiBaseUrl}/whatsapp/test`, {
      phone: phone?.trim() || undefined,
    });
  }

  sendMessage(phone: string, text: string): Observable<WhatsAppSendResult> {
    return this.http.post<WhatsAppSendResult>(`${environment.apiBaseUrl}/whatsapp/send`, {
      phone,
      text,
    });
  }
}
