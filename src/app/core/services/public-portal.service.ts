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
import { setActiveCurrency, setActiveDepositPercent } from '../utils/salon-format.utils';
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
const PORTAL_CACHE_TTL_MS = 30 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 45000;

@Injectable({
  providedIn: 'root',
})
export class PublicPortalService {
  private readonly http = inject(HttpClient);
  private memoryCache: { savedAt: number; payload: PublicPortalPayload } | null = null;
  private inflight$?: Observable<PublicPortalPayload>;

  getCachedPortal(): PublicPortalPayload | null {
    if (this.memoryCache) {
      return this.memoryCache.payload;
    }
    try {
      const raw = localStorage.getItem(PORTAL_CACHE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as { savedAt: number; payload: PublicPortalPayload };
      if (!parsed?.payload) {
        return null;
      }
      this.memoryCache = parsed;
      setActiveCurrency(parsed.payload.settings?.currency);
      setActiveDepositPercent(parsed.payload.settings?.depositPercent ?? 50);
      return parsed.payload;
    } catch {
      return null;
    }
  }

  isCacheFresh(): boolean {
    if (!this.memoryCache) return false;
    return Date.now() - this.memoryCache.savedAt <= PORTAL_CACHE_TTL_MS;
  }

  getPortal(forceRefresh = false): Observable<PublicPortalPayload> {
    if (!forceRefresh && this.inflight$) {
      return this.inflight$;
    }

    const request$ = this.http
      .get<PublicPortalPayload>(`${environment.apiBaseUrl}/public/portal`)
      .pipe(
        timeout(REQUEST_TIMEOUT_MS),
        retry({ count: 2, delay: 1200 }),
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
    setActiveCurrency(payload.settings?.currency);
    setActiveDepositPercent(payload.settings?.depositPercent ?? 50);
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
