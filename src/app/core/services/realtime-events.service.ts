import { HttpClient } from '@angular/common/http';
import { inject, Injectable, OnDestroy } from '@angular/core';
import {
  createRealtimeClient,
  type LiveQuerySnapshot,
  type MaterializedLiveQuerySubscription,
  type RealtimeClient,
  type SealedLiveQuery,
} from '@neon/realtime/client';
import { firstValueFrom, Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface RealtimeEvent {
  id: number;
  name: string;
  created_at: string;
}

@Injectable({ providedIn: 'root' })
export class RealtimeEventsService implements OnDestroy {
  private readonly http = inject(HttpClient);
  private client?: RealtimeClient;
  private subscription?: MaterializedLiveQuerySubscription<RealtimeEvent>;

  readonly isEnabled = Boolean(
    environment.realtimeEnabled &&
      environment.realtimeUrl &&
      environment.realtimeSealApiUrl,
  );

  async subscribe(onChange: (snapshot: LiveQuerySnapshot<RealtimeEvent>) => void): Promise<boolean> {
    if (!this.isEnabled) {
      return false;
    }
    const sealed = await firstValueFrom(
      this.http.get<SealedLiveQuery<RealtimeEvent>>(`${environment.realtimeSealApiUrl}/events/live`),
    );
    if (!sealed) {
      throw new Error('Realtime query was not returned');
    }
    if (!this.client) {
      this.client = createRealtimeClient({ url: environment.realtimeUrl });
    }
    this.subscription?.unsubscribe();
    this.subscription = this.client.subscribe(sealed);
    this.subscription.onChange(onChange);
    return true;
  }

  insert(name: string): Observable<RealtimeEvent> {
    return this.http.post<RealtimeEvent>(`${environment.realtimeSealApiUrl}/events`, { name });
  }

  ngOnDestroy(): void {
    this.subscription?.unsubscribe();
    this.client?.close();
  }
}
