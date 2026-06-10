// src/lib/sanitize.ts

export function sanitizeInput(input: string): string {
  // Remove HTML tags
  let sanitized = input.replace(/<[^>]*>/g, '');
  
  // Remove script tags
  sanitized = sanitized.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
  
  // Remove JavaScript protocol
  sanitized = sanitized.replace(/javascript:/gi, '');
  
  // Remove onclick, onerror, etc.
  sanitized = sanitized.replace(/on\w+\s*=/gi, '');
  
  // Trim whitespace
  sanitized = sanitized.trim();
  
  // Limit length
  sanitized = sanitized.slice(0, 5000);
  
  return sanitized;
}

// Apply to all user inputs
export function validateAndSanitizeBusinessData(data: any) {
  return {
    name: sanitizeInput(data.name || ''),
    address: sanitizeInput(data.address || ''),
    description: sanitizeInput(data.description || ''),
    phone: (data.phone || '').replace(/[^0-9+]/g, ''), // Only numbers and plus
    email: (data.email || '').toLowerCase().trim(),
  };
}
