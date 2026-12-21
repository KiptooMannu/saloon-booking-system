export function getChevronLeftIcon(
  cls = 'size-5 sm:size-6 bg-transparent text-gray-700 rtl:rotate-180 dark:text-gray-400',
): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="${cls}"><path d="M15 18l-6-6 6-6" /></svg>`;
}

export function getChevronRightIcon(
  cls = 'size-5 sm:size-6 bg-transparent text-gray-700 rtl:rotate-180 dark:text-gray-400',
): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="${cls}"><path d="M9 18l6-6-6-6" /></svg>`;
}
