export const SUBMISSION_ALLOWED_MIME_TYPES = [
  // Images
  'image/jpeg',
  'image/png',
  'image/heic',
  'image/webp',
  // Video
  'video/mp4',
  'video/quicktime',
  // Documents
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
] as const;

export const SUBMISSION_ALLOWED_EXTENSIONS = [
  '.jpg',
  '.jpeg',
  '.png',
  '.heic',
  '.webp',
  '.mp4',
  '.mov',
  '.pdf',
  '.docx',
] as const;

export const SUBMISSION_ACCEPT =
  '.jpg,.jpeg,.png,.heic,.webp,.mp4,.mov,.pdf,.docx,' +
  'image/jpeg,image/png,image/heic,image/webp,' +
  'video/mp4,video/quicktime,' +
  'application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document';

const EXT_TO_MIME: Record<string, (typeof SUBMISSION_ALLOWED_MIME_TYPES)[number]> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.heic': 'image/heic',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.mov': 'video/quicktime',
  '.pdf': 'application/pdf',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

export function getFileExtension(fileName: string): string {
  const idx = fileName.lastIndexOf('.');
  if (idx === -1) return '';
  return fileName.slice(idx).toLowerCase();
}

export function isSubmissionFileAllowed(file: File): boolean {
  const ext = getFileExtension(file.name);
  const hasAllowedMime = !!file.type && SUBMISSION_ALLOWED_MIME_TYPES.includes(file.type as any);
  const hasAllowedExt = SUBMISSION_ALLOWED_EXTENSIONS.includes(ext as any);
  return hasAllowedMime || hasAllowedExt;
}

export function inferSubmissionContentType(file: File): string | undefined {
  const ext = getFileExtension(file.name);
  if (ext && EXT_TO_MIME[ext]) return EXT_TO_MIME[ext];

  if (file.type && SUBMISSION_ALLOWED_MIME_TYPES.includes(file.type as any)) return file.type;

  return undefined;
}
