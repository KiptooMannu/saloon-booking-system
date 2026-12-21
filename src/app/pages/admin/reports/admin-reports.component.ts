import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnDestroy, OnInit, signal } from '@angular/core';
import {
  ApexAxisChartSeries,
  ApexChart,
  ApexDataLabels,
  ApexGrid,
  ApexPlotOptions,
  ApexTooltip,
  ApexXAxis,
  ApexYAxis,
  NgApexchartsModule,
} from 'ng-apexcharts';
import { Subscription } from 'rxjs';
import { ReportSummary } from '../../../core/models';
import { ReportService } from '../../../core/services/report.service';
import { ThemeService } from '../../../core/services/theme.service';
import { formatKes } from '../../../core/utils/salon-format.utils';
import { PageBreadcrumbComponent } from '../../../shared/components/common/page-breadcrumb/page-breadcrumb.component';
import { ButtonComponent } from '../../../shared/components/ui/button/button.component';

@Component({
  selector: 'app-admin-reports',
  imports: [CommonModule, NgApexchartsModule, PageBreadcrumbComponent, ButtonComponent],
  template: `
    <app-page-breadcrumb pageTitle="Reports & Analytics" />

    <div class="mb-6 flex flex-wrap items-center justify-between gap-3">
      <p class="text-sm text-gray-500 dark:text-gray-400">
        Financial breakdown distinguishing recorded revenue, unpaid pending balances, and refunds.
      </p>
      <div class="flex gap-2.5">
        <button app-button variant="outline" size="sm" type="button" (click)="exportCsv()">
          Export CSV
        </button>
        <button app-button size="sm" type="button" (click)="printReport()">
          Print Summary
        </button>
      </div>
    </div>

    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 md:gap-6">
      <div class="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
        <p class="text-xs text-gray-500 dark:text-gray-400">Recorded Revenue</p>
        <p class="mt-2 text-2xl font-bold text-gray-900 dark:text-white tabular-nums">{{ formatKes(report().totalRevenueKes) }}</p>
      </div>
      <div class="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
        <p class="text-xs text-gray-500 dark:text-gray-400">Pending / Unpaid Balances</p>
        <p class="mt-2 text-2xl font-bold text-warning-600 dark:text-warning-400 tabular-nums">{{ formatKes(report().pendingRevenueKes) }}</p>
      </div>
      <div class="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
        <p class="text-xs text-gray-500 dark:text-gray-400">Total Bookings</p>
        <p class="mt-2 text-2xl font-bold text-gray-900 dark:text-white tabular-nums">{{ report().totalBookings }}</p>
      </div>
      <div class="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
        <p class="text-xs text-gray-500 dark:text-gray-400">Fulfillment / Conversion Rate</p>
        <p class="mt-2 text-2xl font-bold text-brand-600 dark:text-brand-400 tabular-nums">{{ report().conversionRatePercent }}%</p>
      </div>
    </div>

    <div class="mt-6 grid grid-cols-12 gap-5 md:gap-6">
      <div class="col-span-12 rounded-2xl border border-gray-200 bg-white p-6 xl:col-span-7 dark:border-gray-800 dark:bg-white/[0.03]">
        <h2 class="mb-1 text-lg font-semibold text-gray-900 dark:text-white">Revenue Overview</h2>
        <p class="mb-4 text-xs text-gray-500 dark:text-gray-400">Monthly KES revenue volume</p>
        <apx-chart
          [series]="revenueSeries()"
          [chart]="barChart"
          [colors]="barColors"
          [plotOptions]="barPlotOptions"
          [dataLabels]="barDataLabels"
          [grid]="barGrid"
          [xaxis]="barXaxis"
          [yaxis]="barYaxis"
          [tooltip]="barTooltip"
        />
      </div>

      <div class="col-span-12 rounded-2xl border border-gray-200 bg-white p-6 xl:col-span-5 dark:border-gray-800 dark:bg-white/[0.03]">
        <h2 class="mb-4 text-lg font-semibold text-gray-900 dark:text-white">Operational Breakdown</h2>
        <dl class="space-y-3 text-sm">
          <div class="flex justify-between rounded-xl bg-gray-50 px-4 py-3 dark:bg-gray-950">
            <dt class="text-gray-600 dark:text-gray-300">Completed Appointments</dt>
            <dd class="font-bold text-success-600 tabular-nums">{{ report().completedBookings }}</dd>
          </div>
          <div class="flex justify-between rounded-xl bg-gray-50 px-4 py-3 dark:bg-gray-950">
            <dt class="text-gray-600 dark:text-gray-300">Cancelled / Rejected</dt>
            <dd class="font-bold text-error-600 tabular-nums">{{ report().cancelledOrRejectedBookings }}</dd>
          </div>
          <div class="flex justify-between rounded-xl bg-gray-50 px-4 py-3 dark:bg-gray-950">
            <dt class="text-gray-600 dark:text-gray-300">No-shows</dt>
            <dd class="font-bold text-warning-600 tabular-nums">{{ report().noShowBookings }}</dd>
          </div>
          <div class="flex justify-between rounded-xl bg-gray-50 px-4 py-3 dark:bg-gray-950">
            <dt class="text-gray-600 dark:text-gray-300">Refunded Transactions</dt>
            <dd class="font-bold text-gray-900 dark:text-white tabular-nums">{{ formatKes(report().refundedRevenueKes) }}</dd>
          </div>
        </dl>
      </div>

      <div class="col-span-12 rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03]">
        <h2 class="mb-4 text-lg font-semibold text-gray-900 dark:text-white">Popular Services Performance</h2>
        <div class="overflow-x-auto">
          <table class="min-w-full text-start text-sm">
            <thead>
              <tr class="border-b border-gray-200 text-xs uppercase text-gray-400 dark:border-gray-800">
                <th class="py-3 pe-4 text-start font-medium">Service</th>
                <th class="py-3 pe-4 text-end font-medium">Bookings</th>
                <th class="py-3 pe-4 text-end font-medium">Share</th>
                <th class="py-3 text-end font-medium">Estimated Revenue</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-100 dark:divide-gray-800">
              @for (item of report().popularServices; track item.serviceId) {
                <tr>
                  <td class="py-3 pe-4 font-medium text-gray-900 dark:text-white">{{ item.serviceName }}</td>
                  <td class="py-3 pe-4 text-end tabular-nums text-gray-700 dark:text-gray-300">{{ item.bookingsCount }}</td>
                  <td class="py-3 pe-4 text-end tabular-nums text-gray-700 dark:text-gray-300">{{ item.percentage }}%</td>
                  <td class="py-3 text-end font-semibold tabular-nums text-gray-900 dark:text-white">{{ formatKes(item.revenueKes) }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
})
export class AdminReportsComponent implements OnInit, OnDestroy {
  private readonly reportService = inject(ReportService);
  private readonly themeService = inject(ThemeService);
  private themeSub?: Subscription;
  private dataSub?: Subscription;

  readonly report = signal<ReportSummary>({
    totalRevenueKes: 0,
    pendingRevenueKes: 0,
    refundedRevenueKes: 0,
    totalBookings: 0,
    completedBookings: 0,
    cancelledOrRejectedBookings: 0,
    noShowBookings: 0,
    conversionRatePercent: 0,
    popularServices: [],
    monthlyTrend: [],
  });

  readonly revenueSeries = computed<ApexAxisChartSeries>(() => [
    {
      name: 'Revenue (KES)',
      data: this.report().monthlyTrend.map((m) => m.revenueKes),
    },
  ]);

  barChart: ApexChart = {
    fontFamily: 'Outfit, sans-serif',
    height: 280,
    type: 'bar',
    toolbar: { show: false },
  };
  barColors: string[] = ['#7A5AF8'];
  barPlotOptions: ApexPlotOptions = {
    bar: { borderRadius: 8, columnWidth: '42%' },
  };
  barDataLabels: ApexDataLabels = { enabled: false };
  barGrid: ApexGrid = {
    borderColor: '#F2F4F7',
    xaxis: { lines: { show: false } },
  };
  barXaxis: ApexXAxis = {
    categories: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
    axisBorder: { show: false },
    axisTicks: { show: false },
  };
  barYaxis: ApexYAxis = {
    labels: {
      formatter: (val: number) => `${Math.round(val / 1000)}k`,
    },
  };
  barTooltip: ApexTooltip = {
    y: { formatter: (val: number) => formatKes(val) },
  };

  readonly formatKes = formatKes;

  ngOnInit(): void {
    this.dataSub = this.reportService.getReportsSummary().subscribe((report) => this.report.set(report));
    this.themeSub = this.themeService.isDarkMode$.subscribe((isDark) => {
      const labelColor = isDark ? '#98A2B3' : '#667085';
      this.barGrid = { ...this.barGrid, borderColor: isDark ? '#1D2939' : '#F2F4F7' };
      this.barXaxis = {
        ...this.barXaxis,
        categories: this.report().monthlyTrend.map((m) => m.label),
        labels: { style: { colors: [labelColor] } },
      };
      this.barYaxis = {
        ...this.barYaxis,
        labels: {
          style: { colors: [labelColor] },
          formatter: (val: number) => `${Math.round(val / 1000)}k`,
        },
      };
    });
  }

  ngOnDestroy(): void {
    this.themeSub?.unsubscribe();
    this.dataSub?.unsubscribe();
  }

  exportCsv(): void {
    const r = this.report();
    const lines = [
      'Service,Bookings,Share%,RevenueKES',
      ...r.popularServices.map(
        (s) => `"${s.serviceName.replace(/"/g, '""')}",${s.bookingsCount},${s.percentage},${s.revenueKes}`,
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'salonflow-report.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  printReport(): void {
    if (typeof window !== 'undefined') window.print();
  }
}
