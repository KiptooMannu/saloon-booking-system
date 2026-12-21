import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Review } from '../models';

@Injectable({
  providedIn: 'root',
})
export class ReviewService {
  private readonly http = inject(HttpClient);

  getReviews(): Observable<Review[]> {
    return this.http.get<Review[]>(`${environment.apiBaseUrl}/reviews`);
  }

  submitReview(params: {
    appointmentId: string;
    rating: number;
    comment: string;
  }): Observable<Review> {
    return this.http.post<Review>(`${environment.apiBaseUrl}/reviews`, params);
  }

  respondToReview(reviewId: string, adminResponse: string): Observable<Review> {
    return this.http.patch<Review>(
      `${environment.apiBaseUrl}/reviews/${reviewId}/response`,
      { adminResponse },
    );
  }
}
