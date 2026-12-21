import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { GridShapeComponent } from '../../../shared/components/common/grid-shape/grid-shape.component';
import { ThemeToggleTwoComponent } from '../../../shared/components/common/theme-toggle-two/theme-toggle-two.component';

@Component({
  selector: 'app-auth-page-layout',
  imports: [RouterModule, GridShapeComponent, ThemeToggleTwoComponent],
  templateUrl: './auth-page-layout.component.html',
})
export class AuthPageLayoutComponent {}
