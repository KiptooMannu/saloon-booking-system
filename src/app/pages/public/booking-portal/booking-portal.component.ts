import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterModule } from '@angular/router';
import {
  BusinessSettings,
  Customer,
  Employee,
  Review,
  SalonService,
  ServiceCategory,
} from '../../../core/models';
import {
  PublicPortalPayload,
  PublicPortalService,
} from '../../../core/services/public-portal.service';
import {
  RealtimeEvent,
  RealtimeEventsService,
} from '../../../core/services/realtime-events.service';
import { extractApiError } from '../../../core/utils/api-error.utils';
import {
  getAvatarTone,
  getInitials,
  resolveAssetUrl as resolveAsset,
} from '../../../core/utils/asset-url.utils';
import {
  formatDuration,
  formatKes,
  WEEKDAY_NAMES,
} from '../../../core/utils/salon-format.utils';
import { PublicHeaderComponent } from '../../../layout/shell/public-header/public-header.component';

type ServiceSortOption = 'recommended' | 'price-asc' | 'price-desc' | 'duration-asc' | 'name-asc';
type GalleryFilter = 'ALL' | 'tattoo' | 'hair' | 'nails' | 'beauty';

interface LookbookItem {
  id: string;
  title: string;
  category: Exclude<GalleryFilter, 'ALL'>;
  categoryLabel: string;
  imageUrl: string;
  caption: string;
}

const FAVORITES_STORAGE_KEY = 'salonflow-saved-services-v1';

const EMPTY_SETTINGS: BusinessSettings = {
  businessName: 'SalonFlow',
  description: '',
  logoUrl: '/images/logo/salonflow-logo.svg',
  location: '',
  phone: '',
  email: '',
  currency: 'KES',
  openingTime: '08:30',
  closingTime: '18:30',
  workingDays: [1, 2, 3, 4, 5, 6],
  publicHolidays: [],
  bufferMinutes: 15,
  cancellationCutoffHours: 6,
  advanceBookingDaysLimit: 30,
  bookingMode: 'MANUAL_APPROVAL',
  acceptCash: true,
  acceptManualMpesa: true,
  acceptCard: true,
  mpesaPaybillOrTill: '',
};

// Every lookbook card uses a distinct studio photograph with zero duplicates.
const LOOKBOOK_ITEMS: LookbookItem[] = [
  {
    id: 'lb-tattoo-floral',
    title: 'Fine-Line Botanical Arm',
    category: 'tattoo',
    categoryLabel: 'Tattoo',
    imageUrl: '/images/services/photos/tattoo.jpg',
    caption: 'Single-needle floral composition with soft whip shading.',
  },
  {
    id: 'lb-tattoo-back',
    title: 'Japanese Back Piece',
    category: 'tattoo',
    categoryLabel: 'Tattoo',
    imageUrl: '/images/services/photos/tattoo-1.jpg',
    caption: 'Full-back irezumi-inspired linework and dense black saturation.',
  },
  {
    id: 'lb-tattoo-stencil',
    title: 'Custom Placement & Stencil',
    category: 'tattoo',
    categoryLabel: 'Tattoo',
    imageUrl: '/images/services/photos/pexels-4123823.jpg',
    caption: 'Precision sizing and cover-up consultation before ink work begins.',
  },
  {
    id: 'lb-tattoo-session',
    title: 'Live Studio Session',
    category: 'tattoo',
    categoryLabel: 'Tattoo',
    imageUrl: '/images/services/photos/pexels-4123895.jpg',
    caption: 'Sterile, calm workstation for fine lettering and custom pieces.',
  },
  {
    id: 'lb-barber-shave',
    title: 'Classic Straight-Razor Shave',
    category: 'hair',
    categoryLabel: 'Hair & Barber',
    imageUrl: '/images/services/photos/barber.jpg',
    caption: 'Traditional beard sculpt and hot towel grooming ritual.',
  },
  {
    id: 'lb-barber-trim',
    title: 'Precision Beard Line-Up',
    category: 'hair',
    categoryLabel: 'Hair & Barber',
    imageUrl: '/images/services/photos/pexels-1813346.jpg',
    caption: 'Clean fade blend tailored to facial structure.',
  },
  {
    id: 'lb-hair-tools',
    title: 'Styling & Cut Suite',
    category: 'hair',
    categoryLabel: 'Hair & Barber',
    imageUrl: '/images/services/photos/pexels-3992874.jpg',
    caption: 'Salon-grade shears, brushes, and heat protection tools.',
  },
  {
    id: 'lb-hair-wash',
    title: 'Deep Conditioning Ritual',
    category: 'hair',
    categoryLabel: 'Hair & Barber',
    imageUrl: '/images/services/photos/pexels-3993449.jpg',
    caption: 'Hydrating basin wash paired with a restorative scalp massage.',
  },
  {
    id: 'lb-nails-art',
    title: 'Glossy Dark Nail Art',
    category: 'nails',
    categoryLabel: 'Nails',
    imageUrl: '/images/services/photos/nails.jpg',
    caption: 'Custom editorial finishes built for shine and durability.',
  },
  {
    id: 'lb-nails-red',
    title: 'Classic Red Luxury Manicure',
    category: 'nails',
    categoryLabel: 'Nails',
    imageUrl: '/images/services/photos/pexels-3997386.jpg',
    caption: 'Detailed cuticle prep and mirror-gloss lacquer finish.',
  },
  {
    id: 'lb-nails-uv',
    title: 'UV Gel Cure Finish',
    category: 'nails',
    categoryLabel: 'Nails',
    imageUrl: '/images/services/photos/nails-manicure-art.jpg',
    caption: 'Long-wear structured gel manicure cured to perfection.',
  },
  {
    id: 'lb-nails-pedi',
    title: 'Spa Pedicure Care',
    category: 'nails',
    categoryLabel: 'Nails',
    imageUrl: '/images/services/photos/nails-spa-pedicure.jpg',
    caption: 'Gentle cuticle work, exfoliation, and restorative moisture.',
  },
  {
    id: 'lb-nails-acrylic',
    title: 'Acrylic & Extensions',
    category: 'nails',
    categoryLabel: 'Nails',
    imageUrl: '/images/services/photos/pexels-3997391.jpg',
    caption: 'Sculpted length and balance with hygienic gloved technique.',
  },
  {
    id: 'lb-beauty-makeup',
    title: 'Event & Glam Makeup',
    category: 'beauty',
    categoryLabel: 'Beauty & Spa',
    imageUrl: '/images/services/photos/beauty.jpg',
    caption: 'Soft-glam finishes for weddings, shoots, and celebrations.',
  },
  {
    id: 'lb-beauty-lashes',
    title: 'Brows & Lash Definition',
    category: 'beauty',
    categoryLabel: 'Beauty & Spa',
    imageUrl: '/images/services/photos/beauty-lashes-brows.jpg',
    caption: 'Natural lash extensions paired with mapped brow shaping.',
  },
  {
    id: 'lb-spa-facial',
    title: 'Glow Facial Therapy',
    category: 'beauty',
    categoryLabel: 'Beauty & Spa',
    imageUrl: '/images/services/photos/pexels-3997989.jpg',
    caption: 'Brightening cleanse and gentle facial drainage massage.',
  },
  {
    id: 'lb-spa-massage',
    title: 'Full-Body Relaxation',
    category: 'beauty',
    categoryLabel: 'Beauty & Spa',
    imageUrl: '/images/services/photos/pexels-3997992.jpg',
    caption: 'Quiet treatment suite designed for deep stress relief.',
  },
  {
    id: 'lb-spa-oil',
    title: 'Aromatherapy Oil Ritual',
    category: 'beauty',
    categoryLabel: 'Beauty & Spa',
    imageUrl: '/images/services/photos/spa.jpg',
    caption: 'Warm botanical oils tailored to skin hydration and calm.',
  },
];

@Component({
  selector: 'app-booking-portal',
  imports: [CommonModule, RouterModule, PublicHeaderComponent],
  templateUrl: './booking-portal.component.html',
})
export class BookingPortalComponent implements OnInit {
  private readonly portalService = inject(PublicPortalService);
  private readonly realtimeEvents = inject(RealtimeEventsService);
  private readonly servicesPerPage = 9;

  readonly loading = signal<boolean>(true);
  readonly refreshing = signal<boolean>(false);
  readonly errorMsg = signal<string>('');
  readonly settings = signal<BusinessSettings>(EMPTY_SETTINGS);
  readonly categories = signal<ServiceCategory[]>([]);
  readonly activeServices = signal<SalonService[]>([]);
  readonly activeEmployees = signal<Employee[]>([]);
  readonly reviews = signal<Review[]>([]);
  readonly reviewCustomers = signal<Customer[]>([]);
  readonly selectedCategoryId = signal<string>('ALL');
  readonly serviceSearch = signal<string>('');
  readonly serviceSort = signal<ServiceSortOption>('recommended');
  readonly showSavedOnly = signal<boolean>(false);
  readonly servicePage = signal<number>(1);
  readonly savedServiceIds = signal<string[]>(this.readSavedIds());
  readonly quickViewService = signal<SalonService | null>(null);
  readonly galleryFilter = signal<GalleryFilter>('ALL');
  readonly lightboxItem = signal<LookbookItem | null>(null);

  readonly realtimeEnabled = this.realtimeEvents.isEnabled;
  readonly realtimeEventsRows = signal<RealtimeEvent[]>([]);
  readonly realtimeStatus = signal<string>('Connecting...');
  readonly realtimeName = signal<string>('');
  readonly realtimeError = signal<string>('');

  readonly categoryCounts = computed(() => {
    const map = new Map<string, number>();
    for (const s of this.activeServices()) {
      map.set(s.categoryId, (map.get(s.categoryId) ?? 0) + 1);
    }
    return map;
  });

  readonly filteredServices = computed(() => {
    const cat = this.selectedCategoryId();
    const search = this.serviceSearch().trim().toLowerCase();
    const savedOnly = this.showSavedOnly();
    const savedSet = new Set(this.savedServiceIds());
    const sort = this.serviceSort();

    let list = cat === 'ALL'
      ? [...this.activeServices()]
      : this.activeServices().filter((s) => s.categoryId === cat);

    if (savedOnly) {
      list = list.filter((s) => savedSet.has(s.id));
    }

    if (search) {
      list = list.filter((service) =>
        `${service.name} ${service.description} ${this.getCategoryName(service.categoryId)}`
          .toLowerCase()
          .includes(search),
      );
    }

    switch (sort) {
      case 'price-asc':
        list.sort((a, b) => a.priceKes - b.priceKes);
        break;
      case 'price-desc':
        list.sort((a, b) => b.priceKes - a.priceKes);
        break;
      case 'duration-asc':
        list.sort((a, b) => a.durationMinutes - b.durationMinutes);
        break;
      case 'name-asc':
        list.sort((a, b) => a.name.localeCompare(b.name));
        break;
      default:
        break;
    }

    return list;
  });

  readonly servicePageCount = computed(() =>
    Math.max(1, Math.ceil(this.filteredServices().length / this.servicesPerPage)),
  );

  readonly pagedServices = computed(() => {
    const page = Math.min(this.servicePage(), this.servicePageCount());
    const start = (page - 1) * this.servicesPerPage;
    return this.filteredServices().slice(start, start + this.servicesPerPage);
  });

  readonly filteredLookbook = computed(() => {
    const filter = this.galleryFilter();
    if (filter === 'ALL') return LOOKBOOK_ITEMS;
    return LOOKBOOK_ITEMS.filter((item) => item.category === filter);
  });

  readonly recentReviews = computed(() => {
    const customers = this.reviewCustomers();
    const services = this.activeServices();
    const employees = this.activeEmployees();
    return [...this.reviews()]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 6)
      .map((r) => ({
        ...r,
        customerName: customers.find((c) => c.id === r.customerId)?.fullName ?? 'Verified Client',
        serviceName: services.find((s) => s.id === r.serviceId)?.name ?? 'Salon Service',
        employeeName: employees.find((e) => e.id === r.employeeId)?.fullName ?? 'Specialist',
      }));
  });

  readonly openDaysLabel = computed(() => {
    const days = [...this.settings().workingDays].sort((a, b) => a - b);
    if (days.length === 0) return 'By appointment';
    return days.map((d) => WEEKDAY_NAMES[d].slice(0, 3)).join(', ');
  });

  readonly formatKes = formatKes;
  readonly formatDuration = formatDuration;
  readonly getInitials = getInitials;
  readonly getAvatarTone = getAvatarTone;
  readonly failedAvatarIds = signal<Set<string>>(new Set());

  ngOnInit(): void {
    const cached = this.portalService.getCachedPortal();
    if (cached) {
      this.applyPortal(cached);
      this.loading.set(false);
    }

    this.loadPortal();

    if (this.realtimeEnabled) {
      this.realtimeEvents.subscribe((snapshot) => {
        this.realtimeStatus.set(snapshot.status);
        this.realtimeEventsRows.set([...(snapshot.data ?? [])]);
        this.realtimeError.set(snapshot.error?.message ?? '');
      }).catch((error: unknown) => {
        this.realtimeStatus.set('error');
        this.realtimeError.set(error instanceof Error ? error.message : 'Realtime unavailable');
      });
    }
  }

  loadPortal(forceRefresh = false): void {
    this.errorMsg.set('');
    this.refreshing.set(true);
    this.portalService.getPortal(forceRefresh).subscribe({
      next: (data) => {
        this.applyPortal(data);
        this.loading.set(false);
        this.refreshing.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.refreshing.set(false);
        if (this.activeServices().length === 0) {
          this.errorMsg.set(extractApiError(err, 'Unable to load salon services right now.'));
        }
      },
    });
  }

  private applyPortal(data: PublicPortalPayload): void {
    this.settings.set(data.settings);
    this.categories.set([...data.categories].sort((a, b) => a.sortOrder - b.sortOrder));
    this.activeServices.set(data.services.filter((s) => s.active));
    this.activeEmployees.set(data.employees.filter((e) => e.active));
    this.reviews.set(data.reviews);
    this.reviewCustomers.set(data.reviewCustomers);
  }

  getCategoryName(categoryId: string): string {
    return this.categories().find((c) => c.id === categoryId)?.name ?? 'General';
  }

  getCategoryCount(categoryId: string): number {
    return this.categoryCounts().get(categoryId) ?? 0;
  }

  resolveAssetUrl(url: string | null | undefined, fallback = 'images/services/photos/hair-salon.jpg'): string {
    return resolveAsset(url, fallback);
  }

  onImageError(event: Event, fallback = 'images/services/photos/hair-salon.jpg'): void {
    const img = event.target as HTMLImageElement | null;
    if (!img || img.dataset['fallbackApplied']) return;
    img.dataset['fallbackApplied'] = '1';
    img.src = resolveAsset(fallback, fallback);
  }

  hasEmployeeAvatar(emp: Employee): boolean {
    const url = (emp.avatarUrl ?? '').trim();
    return Boolean(url) && !this.failedAvatarIds().has(emp.id);
  }

  onAvatarError(employeeId: string): void {
    this.failedAvatarIds.update((prev) => {
      const next = new Set(prev);
      next.add(employeeId);
      return next;
    });
  }

  selectCategory(categoryId: string): void {
    this.selectedCategoryId.set(categoryId);
    this.showSavedOnly.set(false);
    this.servicePage.set(1);
  }

  toggleSavedOnly(): void {
    this.showSavedOnly.update((v) => !v);
    if (this.showSavedOnly()) {
      this.selectedCategoryId.set('ALL');
    }
    this.servicePage.set(1);
  }

  updateServiceSearch(search: string): void {
    this.serviceSearch.set(search);
    this.servicePage.set(1);
  }

  updateServiceSort(sort: ServiceSortOption): void {
    this.serviceSort.set(sort);
    this.servicePage.set(1);
  }

  changeServicePage(page: number): void {
    if (page >= 1 && page <= this.servicePageCount()) {
      this.servicePage.set(page);
    }
  }

  isSaved(serviceId: string): boolean {
    return this.savedServiceIds().includes(serviceId);
  }

  toggleFavorite(serviceId: string, event?: Event): void {
    event?.stopPropagation();
    const current = this.savedServiceIds();
    const next = current.includes(serviceId)
      ? current.filter((id) => id !== serviceId)
      : [...current, serviceId];
    this.savedServiceIds.set(next);
    try {
      localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors in privacy mode.
    }
  }

  openQuickView(service: SalonService): void {
    this.quickViewService.set(service);
  }

  closeQuickView(): void {
    this.quickViewService.set(null);
  }

  getEligibleEmployees(service: SalonService): Employee[] {
    return this.activeEmployees().filter(
      (emp) => emp.serviceIds.includes(service.id) || service.assignedEmployeeIds.includes(emp.id),
    );
  }

  setGalleryFilter(filter: GalleryFilter): void {
    this.galleryFilter.set(filter);
  }

  openLightbox(item: LookbookItem): void {
    this.lightboxItem.set(item);
  }

  closeLightbox(): void {
    this.lightboxItem.set(null);
  }

  addRealtimeEvent(): void {
    if (!this.realtimeEnabled) return;
    const name = this.realtimeName().trim();
    if (!name) return;
    this.realtimeEvents.insert(name).subscribe({
      next: () => this.realtimeName.set(''),
      error: (error) => this.realtimeError.set(error?.error?.message ?? 'Could not add event'),
    });
  }

  getEmployeeRating(employeeId: string): { avg: string; count: number } {
    const list = this.reviews().filter((r) => r.employeeId === employeeId);
    if (list.length === 0) return { avg: 'New', count: 0 };
    const avg = list.reduce((sum, r) => sum + r.rating, 0) / list.length;
    return { avg: avg.toFixed(1), count: list.length };
  }

  getEmployeeServiceCount(employeeId: string): number {
    return this.activeServices().filter((s) =>
      s.assignedEmployeeIds.includes(employeeId),
    ).length;
  }

  private readSavedIds(): string[] {
    try {
      const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : [];
    } catch {
      return [];
    }
  }
}
