// Standalone replacement for AWS Quick's RuntimeLib `downloadFile`.
// Triggers a normal browser download of a Blob.
import { sanitizeFilename } from './validation';

export async function downloadFile(filename: string, blob: Blob): Promise<void> {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = sanitizeFilename(filename, 'download');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
