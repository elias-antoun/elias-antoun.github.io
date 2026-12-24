/** Shows the command palette from a control elsewhere on the page. */
export const OPEN_PALETTE = 'site:open-palette';

/** Opens a project's write-up by pressing its card, which owns the sheet. */
export function openProject(slug: string) {
  document.querySelector<HTMLElement>(`[data-sheet-open="${slug}"]`)?.click();
}
