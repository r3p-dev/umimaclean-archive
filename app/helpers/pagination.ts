export const PER_PAGE_OPTIONS = [10, 25, 50] as const
export type PerPageOption = (typeof PER_PAGE_OPTIONS)[number]
export const DEFAULT_PER_PAGE: PerPageOption = 25

/**
 * Parses an optional `per` query param into one of 10 | 25 | 50, falling back to 25.
 */
export function parsePerPage(raw: unknown): PerPageOption {
  const num = Number(raw)
  if (num === 10 || num === 25 || num === 50) {
    return num
  }
  return DEFAULT_PER_PAGE
}

/**
 * Parses an optional `page` query param into a positive integer, falling back to 1.
 */
export function parsePage(raw: unknown): number {
  const num = Number(raw)
  return Number.isInteger(num) && num > 0 ? num : 1
}
