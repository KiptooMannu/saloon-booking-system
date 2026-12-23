import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable, OnDestroy, signal } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderRole: 'CUSTOMER' | 'EMPLOYEE' | 'ADMIN' | 'SYSTEM';
  senderName: string;
  body: string;
  createdAt: string;
}

export interface ChatConversation {
  id: string;
  type: 'ENQUIRY' | 'BOOKING' | 'EMPLOYEE';
  appointmentId?: string | null;
  bookingReference?: string | null;
  visitorName: string;
  visitorEmail?: string | null;
  visitorPhone?: string | null;
  status: string;
  unreadAdminCount: number;
  lastMessagePreview: string;
  lastMessageAt: string;
  createdAt: string;
  totalPrice?: number | null;
  depositAmount?: number | null;
  depositPaid: boolean;
  appointmentStatus?: string | null;
  serviceName?: string | null;
  appointmentDate?: string | null;
  appointmentTime?: string | null;
}

export interface ChatWsEvent {
  event: 'PRESENCE' | 'MESSAGE' | 'CONVERSATION_UPDATED' | 'TYPING' | 'PONG';
  conversationId?: string;
  message?: ChatMessage;
  conversation?: ChatConversation;
  adminOnline?: boolean;
  onlineAdminCount?: number;
  senderRole?: string;
  senderName?: string;
}

const VISITOR_TOKEN_KEY = 'salonflow-visitor-token-v1';

@Injectable({ providedIn: 'root' })
export class ChatService implements OnDestroy {
  private readonly http = inject(HttpClient);
  private socket?: WebSocket;
  private reconnectTimer?: ReturnType<typeof setTimeout>;
  private pendingActions: string[] = [];

  readonly wsConnected = signal<boolean>(false);
  readonly adminOnline = signal<boolean>(true);
  readonly widgetOpen = signal<boolean>(false);
  readonly requestedBookingRef = signal<string>('');
  readonly events$ = new Subject<ChatWsEvent>();

  getOrCreateVisitorToken(): string {
    try {
      const existing = localStorage.getItem(VISITOR_TOKEN_KEY);
      if (existing) return existing;
      const generated = `vis-${crypto.randomUUID()}`;
      localStorage.setItem(VISITOR_TOKEN_KEY, generated);
      return generated;
    } catch {
      return `vis-${Math.random().toString(36).slice(2)}-${Date.now()}`;
    }
  }

  openWidgetForBooking(bookingReference?: string): void {
    if (bookingReference) {
      this.requestedBookingRef.set(bookingReference);
    }
    this.widgetOpen.set(true);
    this.connectSocket();
  }

  closeWidget(): void {
    this.widgetOpen.set(false);
  }

  connectSocket(subscribeAdmin = false): void {
    if (this.socket && (this.socket.readyState === WebSocket.OPEN || this.socket.readyState === WebSocket.CONNECTING)) {
      if (subscribeAdmin) {
        this.sendFrame({ action: 'SUBSCRIBE_ADMIN' });
      }
      return;
    }

    const wsUrl = this.buildWebSocketUrl();
    try {
      const ws = new WebSocket(wsUrl);
      this.socket = ws;

      ws.onopen = () => {
        this.wsConnected.set(true);
        if (subscribeAdmin) {
          this.sendFrame({ action: 'SUBSCRIBE_ADMIN' });
        }
        while (this.pendingActions.length > 0) {
          const frame = this.pendingActions.shift();
          if (frame) ws.send(frame);
        }
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(String(event.data)) as ChatWsEvent;
          if (data.event === 'PRESENCE' && typeof data.adminOnline === 'boolean') {
            this.adminOnline.set(data.adminOnline);
          }
          this.events$.next(data);
        } catch {
          // Ignore malformed frames.
        }
      };

      ws.onclose = () => {
        this.wsConnected.set(false);
        this.scheduleReconnect(subscribeAdmin);
      };

      ws.onerror = () => {
        this.wsConnected.set(false);
      };
    } catch {
      this.wsConnected.set(false);
    }
  }

  subscribeConversation(conversationId: string): void {
    this.connectSocket();
    this.sendFrame({ action: 'SUBSCRIBE_CONVERSATION', conversationId });
  }

  sendTyping(conversationId: string, senderRole: 'CUSTOMER' | 'ADMIN', senderName: string): void {
    this.sendFrame({ action: 'TYPING', conversationId, senderRole, senderName });
  }

  getAllConversations(): Observable<ChatConversation[]> {
    return this.http.get<ChatConversation[]>(`${environment.apiBaseUrl}/chat/conversations`);
  }

  getPortalConversations(): Observable<ChatConversation[]> {
    return this.http.get<ChatConversation[]>(`${environment.apiBaseUrl}/chat/portal-conversations`);
  }

  openEmployeeChat(employeeId: string, initialMessage?: string): Observable<ChatConversation> {
    return this.http.post<ChatConversation>(`${environment.apiBaseUrl}/chat/employee-chat`, {
      employeeId,
      initialMessage: initialMessage?.trim() || undefined,
    });
  }

  getMyConversations(): Observable<ChatConversation[]> {
    const params = new HttpParams().set('visitorToken', this.getOrCreateVisitorToken());
    return this.http.get<ChatConversation[]>(`${environment.apiBaseUrl}/chat/my-conversations`, { params });
  }

  startEnquiry(payload: {
    visitorName: string;
    visitorEmail?: string;
    visitorPhone?: string;
    message: string;
  }): Observable<ChatConversation> {
    return this.http.post<ChatConversation>(`${environment.apiBaseUrl}/chat/enquiries`, {
      ...payload,
      visitorToken: this.getOrCreateVisitorToken(),
    });
  }

  openBookingChat(bookingReference: string): Observable<ChatConversation> {
    return this.http.post<ChatConversation>(`${environment.apiBaseUrl}/chat/booking-chat`, {
      bookingReference: bookingReference.trim(),
      visitorToken: this.getOrCreateVisitorToken(),
    });
  }

  getMessages(conversationId: string, includeVisitorToken = true): Observable<ChatMessage[]> {
    const params = includeVisitorToken
      ? new HttpParams().set('visitorToken', this.getOrCreateVisitorToken())
      : undefined;
    return this.http.get<ChatMessage[]>(
      `${environment.apiBaseUrl}/chat/conversations/${conversationId}/messages`,
      { params },
    );
  }

  sendMessage(
    conversationId: string,
    body: string,
    options?: { senderName?: string; includeVisitorToken?: boolean },
  ): Observable<ChatMessage> {
    return this.http.post<ChatMessage>(
      `${environment.apiBaseUrl}/chat/conversations/${conversationId}/messages`,
      {
        body,
        senderName: options?.senderName,
        visitorToken: options?.includeVisitorToken === false ? undefined : this.getOrCreateVisitorToken(),
      },
    );
  }

  markReadByAdmin(conversationId: string): Observable<ChatConversation> {
    return this.http.post<ChatConversation>(
      `${environment.apiBaseUrl}/chat/conversations/${conversationId}/mark-read`,
      {},
    );
  }

  markDepositPaid(conversationId: string): Observable<ChatConversation> {
    return this.http.post<ChatConversation>(
      `${environment.apiBaseUrl}/chat/conversations/${conversationId}/mark-deposit-paid`,
      {},
    );
  }

  ngOnDestroy(): void {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.socket?.close();
  }

  private sendFrame(frame: Record<string, unknown>): void {
    const serialized = JSON.stringify(frame);
    if (this.socket?.readyState === WebSocket.OPEN) {
      this.socket.send(serialized);
    } else {
      this.pendingActions.push(serialized);
    }
  }

  private scheduleReconnect(subscribeAdmin: boolean): void {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.reconnectTimer = setTimeout(() => this.connectSocket(subscribeAdmin), 5000);
  }

  private buildWebSocketUrl(): string {
    const api = environment.apiBaseUrl;
    if (/^https?:\/\//i.test(api)) {
      const origin = api.replace(/\/api\/?$/i, '');
      return `${origin.replace(/^http/i, 'ws')}/ws/chat`;
    }
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${window.location.host}/ws/chat`;
  }
}
