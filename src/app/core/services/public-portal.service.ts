import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import {
  Observable,
  catchError,
  of,
  retry,
  shareReplay,
  tap,
  throwError,
  timeout,
} from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  BusinessSettings,
  Customer,
  Employee,
  Review,
  SalonService,
  ServiceCategory,
} from '../models';

export interface PublicPortalPayload {
  settings: BusinessSettings;
  categories: ServiceCategory[];
  services: SalonService[];
  employees: Employee[];
  reviews: Review[];
  reviewCustomers: Customer[];
}

const PORTAL_CACHE_KEY = 'salonflow-public-portal-v2';
const PORTAL_CACHE_TTL_MS = 10 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 15000;

@Injectable({
  providedIn: 'root',
})
export class PublicPortalService {
  private readonly http = inject(HttpClient);
  private memoryCache: { savedAt: number; payload: PublicPortalPayload } | null = null;
  private inflight$?: Observable<PublicPortalPayload>;

  getCachedPortal(): PublicPortalPayload | null {
    if (this.memoryCache && Date.now() - this.memoryCache.savedAt <= PORTAL_CACHE_TTL_MS) {
      return this.memoryCache.payload;
    }
    try {
      const raw = localStorage.getItem(PORTAL_CACHE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as { savedAt: number; payload: PublicPortalPayload };
      if (!parsed?.payload || Date.now() - parsed.savedAt > PORTAL_CACHE_TTL_MS) {
        return null;
      }
      this.memoryCache = parsed;
      return parsed.payload;
    } catch {
      return null;
    }
  }

  getPortal(forceRefresh = false): Observable<PublicPortalPayload> {
    if (!forceRefresh && this.inflight$) {
      return this.inflight$;
    }

    const request$ = this.http
      .get<PublicPortalPayload>(`${environment.apiBaseUrl}/public/portal`)
      .pipe(
        timeout(REQUEST_TIMEOUT_MS),
        retry({ count: 1, delay: 800 }),
        tap((payload) => this.saveCache(payload)),
        catchError((error) => {
          this.inflight$ = undefined;
          const stale = this.readAnyCache();
          if (stale && !forceRefresh) {
            return of(stale);
          }
          return throwError(() => error);
        }),
        tap(() => {
          this.inflight$ = undefined;
        }),
        shareReplay(1),
      );

    if (!forceRefresh) {
      this.inflight$ = request$;
    }
    return request$;
  }

  prefetch(): void {
    this.getPortal().subscribe({ error: () => {} });
  }

  private saveCache(payload: PublicPortalPayload): void {
    const entry = { savedAt: Date.now(), payload };
    this.memoryCache = entry;
    try {
      localStorage.setItem(PORTAL_CACHE_KEY, JSON.stringify(entry));
    } catch {
      // Ignore quota / privacy mode errors.
    }
  }

  private readAnyCache(): PublicPortalPayload | null {
    if (this.memoryCache) return this.memoryCache.payload;
    try {
      const raw = localStorage.getItem(PORTAL_CACHE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as { payload?: PublicPortalPayload };
      return parsed.payload ?? null;
    } catch {
      return null;
    }
  }
}
