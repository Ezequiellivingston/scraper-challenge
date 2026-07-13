export function sanitizeFilename(name: string): string {
  return name
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '_')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .substring(0, 200);
}

export function generatePdfFilename(id: string, expediente?: string): string {
  const base = expediente
    ? `${sanitizeFilename(id)}_${sanitizeFilename(expediente)}`
    : sanitizeFilename(id);
  return `${base}.pdf`;
}
