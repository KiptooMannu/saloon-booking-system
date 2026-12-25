import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import {
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { SalonService } from '../../../core/models';
import { SalonFlowStoreService } from '../../../core/services/salon-flow-store.service';
import { ServiceCatalogService } from '../../../core/services/service-catalog.service';
import { resolveAssetUrl as resolveAsset } from '../../../core/utils/asset-url.utils';
import { formatDuration, formatKes } from '../../../core/utils/salon-format.utils';
import { PageBreadcrumbComponent } from '../../../shared/components/common/page-breadcrumb/page-breadcrumb.component';
import { AlertComponent } from '../../../shared/components/ui/alert/alert.component';
import { BadgeComponent } from '../../../shared/components/ui/badge/badge.component';
import { ButtonComponent } from '../../../shared/components/ui/button/button.component';
import { InputDirective } from '../../../shared/components/ui/input/input.directive';

@Component({
  selector: 'app-admin-services',
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    PageBreadcrumbComponent,
    BadgeComponent,
    ButtonComponent,
    InputDirective,
    AlertComponent,
  ],
  templateUrl: './admin-services.component.html',
})
export class AdminServicesComponent {
  private readonly store = inject(SalonFlowStoreService);
  private readonly catalogService = inject(ServiceCatalogService);

  readonly categories = computed(() =>
    [...this.store.categories()].sort((a, b) => a.sortOrder - b.sortOrder),
  );
  readonly employees = this.store.employees;

  readonly selectedCategory = signal<string>('ALL');
  readonly searchTerm = signal<string>('');
  readonly statusFilter = signal<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');

  readonly isServiceModalOpen = signal<boolean>(false);
  readonly isCategoryModalOpen = signal<boolean>(false);
  readonly editingServiceId = signal<string | null>(null);
  readonly selectedEmployeeIds = signal<string[]>([]);
  readonly noticeMsg = signal<string>('');
  readonly errorMsg = signal<string>('');

  readonly filteredServices = computed(() => {
    const cat = this.selectedCategory();
    const q = this.searchTerm().trim().toLowerCase();
    const status = this.statusFilter();
    return this.store.services().filter((srv) => {
      if (cat !== 'ALL' && srv.categoryId !== cat) return false;
      if (status === 'ACTIVE' && !srv.active) return false;
      if (status === 'INACTIVE' && srv.active) return false;
      if (
        q &&
        !srv.name.toLowerCase().includes(q) &&
        !srv.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  });

  readonly serviceForm = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    description: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    categoryId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    priceKes: new FormControl(1000, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(50)],
    }),
    durationMinutes: new FormControl(60, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(15)],
    }),
    imageUrl: new FormControl('/images/cards/card-01.jpg', { nonNullable: true }),
    active: new FormControl(true, { nonNullable: true }),
  });

  readonly categoryForm = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    description: new FormControl('', { nonNullable: true }),
  });

  readonly presetImages = [
    { label: 'Salon Card 1', url: '/images/cards/card-01.jpg' },
    { label: 'Salon Card 2', url: '/images/cards/card-02.jpg' },
    { label: 'Salon Card 3', url: '/images/cards/card-03.jpg' },
    { label: 'Treatment Photo 1', url: '/images/cards/card-01.png' },
    { label: 'Treatment Photo 2', url: '/images/cards/card-02.png' },
    { label: 'Treatment Photo 3', url: '/images/cards/card-03.png' },
  ];

  readonly formatKes = formatKes;
  readonly formatDuration = formatDuration;

  resolveAssetUrl(url: string | null | undefined): string {
    return resolveAsset(url, 'images/cards/card-01.jpg');
  }

  onImageError(event: Event): void {
    const img = event.target as HTMLImageElement | null;
    if (!img || img.dataset['fallbackApplied']) return;
    img.dataset['fallbackApplied'] = '1';
    img.src = resolveAsset('images/cards/card-01.jpg', 'images/cards/card-01.jpg');
  }

  getCategoryName(categoryId: string): string {
    return this.categories().find((c) => c.id === categoryId)?.name ?? 'General';
  }

  getAssignedEmployeeNames(ids: string[]): string {
    if (ids.length === 0) return 'Unassigned';
    return ids
      .map((id) => this.employees().find((e) => e.id === id)?.fullName)
      .filter(Boolean)
      .join(', ');
  }

  openCreateModal(): void {
    this.errorMsg.set('');
    this.editingServiceId.set(null);
    this.selectedEmployeeIds.set([]);
    this.serviceForm.reset({
      name: '',
      description: '',
      categoryId: this.categories()[0]?.id ?? '',
      priceKes: 1000,
      durationMinutes: 45,
      imageUrl: '/images/cards/card-01.jpg',
      active: true,
    });
    this.isServiceModalOpen.set(true);
  }

  openEditModal(service: SalonService): void {
    this.errorMsg.set('');
    this.editingServiceId.set(service.id);
    this.selectedEmployeeIds.set([...service.assignedEmployeeIds]);
    this.serviceForm.reset({
      name: service.name,
      description: service.description,
      categoryId: service.categoryId,
      priceKes: service.priceKes,
      durationMinutes: service.durationMinutes,
      imageUrl: service.imageUrl || '/images/cards/card-01.jpg',
      active: service.active,
    });
    this.isServiceModalOpen.set(true);
  }

  toggleEmployeeAssignment(empId: string): void {
    const current = this.selectedEmployeeIds();
    this.selectedEmployeeIds.set(
      current.includes(empId) ? current.filter((id) => id !== empId) : [...current, empId],
    );
  }

  saveService(): void {
    this.errorMsg.set('');
    if (this.serviceForm.invalid) {
      this.serviceForm.markAllAsTouched();
      return;
    }

    const raw = this.serviceForm.getRawValue();
    this.catalogService
      .saveService({
        id: this.editingServiceId() ?? undefined,
        name: raw.name,
        description: raw.description,
        categoryId: raw.categoryId,
        priceKes: raw.priceKes,
        durationMinutes: raw.durationMinutes,
        imageUrl: raw.imageUrl,
        active: raw.active,
        assignedEmployeeIds: this.selectedEmployeeIds(),
      })
      .subscribe({
        next: (saved) => {
          this.isServiceModalOpen.set(false);
          this.noticeMsg.set(`Saved service "${saved.name}".`);
        },
        error: (err: Error) => this.errorMsg.set(err.message),
      });
  }

  toggleActive(service: SalonService): void {
    this.catalogService.toggleServiceActive(service.id).subscribe({
      next: (updated) =>
        this.noticeMsg.set(
          `"${updated.name}" is now ${updated.active ? 'Active' : 'Inactive'}.`,
        ),
      error: (err: Error) => this.errorMsg.set(err.message),
    });
  }

  saveCategory(): void {
    if (this.categoryForm.invalid) {
      this.categoryForm.markAllAsTouched();
      return;
    }
    const { name, description } = this.categoryForm.getRawValue();
    this.catalogService.createCategory(name, description).subscribe((cat) => {
      this.isCategoryModalOpen.set(false);
      this.categoryForm.reset();
      this.noticeMsg.set(`Category "${cat.name}" created.`);
    });
  }
}
