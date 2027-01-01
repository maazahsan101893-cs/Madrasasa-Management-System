import { getAuthHeaders } from '../lib/firebase';

export const ALLOWED_ANSWER_SHEET_MIMES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
] as const;

export const ALLOWED_IMAGE_MIMES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export function validateUploadFile(
  file: File,
  allowedMimes: readonly string[] = ALLOWED_ANSWER_SHEET_MIMES,
  maxBytes = MAX_UPLOAD_BYTES
): { valid: boolean; error?: string } {
  if (!allowedMimes.includes(file.type)) {
    return {
      valid: false,
      error: `Unsupported file type (${file.type || 'unknown'}). Allowed: ${allowedMimes.join(', ')}.`,
    };
  }
  if (file.size <= 0) {
    return { valid: false, error: 'Selected file is empty.' };
  }
  if (file.size > maxBytes) {
    return {
      valid: false,
      error: `File exceeds the maximum allowed size of ${Math.round(maxBytes / (1024 * 1024))} MB.`,
    };
  }
  return { valid: true };
}

export async function computeFileSha256Hex(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function postAuthenticatedJson<T>(
  url: string,
  payload: unknown
): Promise<T> {
  const headers = await getAuthHeaders();
  let resp = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });

  // Retry once with refreshed ID token if token expired
  if (resp.status === 401) {
    const refreshedHeaders = await getAuthHeaders(true);
    resp = await fetch(url, {
      method: 'POST',
      headers: refreshedHeaders,
      body: JSON.stringify(payload),
    });
  }

  const contentType = resp.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await resp.json() : null;

  if (!resp.ok) {
    const message =
      (data && typeof data === 'object' && 'error' in data && String((data as { error: unknown }).error)) ||
      `Request failed (${resp.status}).`;
    throw new Error(message);
  }
  return data as T;
}
