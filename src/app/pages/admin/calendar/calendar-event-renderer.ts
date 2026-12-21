import {
  getChevronLeftIcon,
  getChevronRightIcon,
} from '../../../shared/utils/calendar-icons';
import { AppointmentStatus } from '../../../core/models';

export { getChevronLeftIcon, getChevronRightIcon };

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function mapAppointmentStatusToCalendarColor(
  status: AppointmentStatus,
): 'primary' | 'success' | 'warning' | 'danger' | 'info' {
  switch (status) {
    case 'CONFIRMED':
      return 'success';
    case 'PENDING':
      return 'warning';
    case 'IN_PROGRESS':
      return 'info';
    case 'COMPLETED':
      return 'primary';
    case 'CANCELLED':
    case 'REJECTED':
    case 'NO_SHOW':
      return 'danger';
  }
}

export function renderSalonCalendarEvent(eventInfo: any): { html: string } {
  const calendarLevel = (
    eventInfo.event.extendedProps?.calendar || 'primary'
  ).toLowerCase();

  const colorMap: Record<
    string,
    { bg: string; dot: string; title: string; time: string }
  > = {
    success: {
      bg: 'border border-green-200 bg-green-50 dark:border-green-500/25 dark:bg-green-500/15',
      dot: 'bg-green-500',
      title: 'text-green-800 dark:text-green-300',
      time: 'text-green-700/80 dark:text-green-400/80',
    },
    danger: {
      bg: 'border border-error-200 bg-error-50 dark:border-error-500/25 dark:bg-error-500/15',
      dot: 'bg-error-500',
      title: 'text-error-700 dark:text-error-300',
      time: 'text-error-600/80 dark:text-error-400/80',
    },
    primary: {
      bg: 'border border-brand-200 bg-brand-50 dark:border-brand-500/25 dark:bg-brand-500/15',
      dot: 'bg-brand-500',
      title: 'text-brand-800 dark:text-brand-300',
      time: 'text-brand-700/80 dark:text-brand-400/80',
    },
    warning: {
      bg: 'border border-orange-200 bg-orange-50 dark:border-orange-500/25 dark:bg-orange-500/15',
      dot: 'bg-orange-500',
      title: 'text-orange-800 dark:text-orange-300',
      time: 'text-orange-700/80 dark:text-orange-400/80',
    },
    info: {
      bg: 'border border-blue-200 bg-blue-50 dark:border-blue-500/25 dark:bg-blue-500/15',
      dot: 'bg-blue-500',
      title: 'text-blue-800 dark:text-blue-300',
      time: 'text-blue-700/80 dark:text-blue-400/80',
    },
  };

  const colors = colorMap[calendarLevel] ?? colorMap['primary'];
  const isTimeGridView =
    !eventInfo.event?.allDay &&
    eventInfo.view?.type &&
    eventInfo.view.type.startsWith('timeGrid');

  const title = escapeHtml(eventInfo.event.title || '');
  const timeText = eventInfo.timeText ? escapeHtml(eventInfo.timeText) : '';

  if (isTimeGridView) {
    return {
      html: `
        <div dir="ltr" class="event-fc-color flex h-full w-full flex-col justify-start overflow-hidden rounded-lg p-1.5 ${colors.bg}">
          <div class="flex items-center gap-1.5">
            <div class="size-2 shrink-0 rounded-full ${colors.dot}"></div>
            <div class="truncate text-xs font-semibold leading-tight ${colors.title}">${title}</div>
          </div>
          ${timeText ? `<div class="mt-0.5 truncate ps-3.5 text-[11px] font-medium ${colors.time}">${timeText}</div>` : ''}
        </div>
      `,
    };
  }

  return {
    html: `
      <div dir="ltr" class="event-fc-color flex items-center rounded-lg py-1 ps-2 pe-2.5 ${colors.bg}">
        <div class="me-1.5 h-3 w-1 shrink-0 rounded-full ${colors.dot}"></div>
        ${timeText ? `<div class="me-1.5 text-[11px] font-medium ${colors.time}">${timeText}</div>` : ''}
        <div class="truncate text-xs font-medium ${colors.title}">${title}</div>
      </div>
    `,
  };
}
