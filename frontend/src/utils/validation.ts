/**
 * Validation utility functions
 */

/**
 * Validate email address
 */
export function isValidEmail(email: string): boolean {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
}

/**
 * Validate conversation ID
 */
export function isValidConversationId(id: string): boolean {
  return id.length > 0 && id.length < 256;
}

/**
 * Validate file type
 */
export function isValidFileType(fileName: string, allowedExtensions: string[]): boolean {
  const ext = fileName.split('.').pop()?.toLowerCase();
  return ext ? allowedExtensions.includes(ext) : false;
}

/**
 * Validate file size
 */
export function isValidFileSize(sizeBytes: number, maxSizeMB: number): boolean {
  return sizeBytes <= maxSizeMB * 1024 * 1024;
}

/**
 * Validate message content
 */
export function isValidMessage(content: string, minLength: number = 1, maxLength: number = 5000): boolean {
  const trimmed = content.trim();
  return trimmed.length >= minLength && trimmed.length <= maxLength;
}

/**
 * Sanitize user input
 */
export function sanitizeInput(input: string): string {
  return input
    .trim()
    .slice(0, 5000)
    .replace(/[<>]/g, '');
}

/**
 * Validate conversation title
 */
export function isValidTitle(title: string): boolean {
  return title.trim().length > 0 && title.length < 256;
}

/**
 * Check if string is valid JSON
 */
export function isValidJSON(str: string): boolean {
  try {
    JSON.parse(str);
    return true;
  } catch {
    return false;
  }
}

/**
 * Get file extension
 */
export function getFileExtension(fileName: string): string {
  return fileName.split('.').pop()?.toLowerCase() || '';
}

/**
 * Check if file is document type
 */
export function isDocumentFile(fileName: string): boolean {
  const documentExtensions = ['pdf', 'docx', 'doc', 'txt', 'xlsx', 'xls', 'pptx', 'ppt'];
  return documentExtensions.includes(getFileExtension(fileName));
}
