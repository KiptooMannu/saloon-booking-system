import { Component } from '@angular/core';
import { Error404Component } from '../../../shared/components/full-width-pages/pages/error-404/error-404.component';

@Component({
  selector: 'app-not-found',
  imports: [Error404Component],
  template: `
    <app-error-404
      title="PAGE NOT FOUND"
      description="The SalonFlow page you requested does not exist or has been moved."
      homeHref="/book-portal"
      homeLinkText="Back to SalonFlow Portal"
    />
  `,
})
export class NotFoundComponent {}
