import { isValidService } from '@/config/services';

export interface ServiceValidationResult {
  valid: boolean;
  service: string;
  error: string | null;
}

export function validateSelectedService(rawService: string): ServiceValidationResult {
  const trimmed = rawService.trim();
  if (!trimmed) {
    return {
      valid: false,
      service: '',
      error: 'Please select the service you received.',
    };
  }
  if (!isValidService(trimmed)) {
    return {
      valid: false,
      service: '',
      error: 'Please select a valid service from the list.',
    };
  }
  return {
    valid: true,
    service: trimmed,
    error: null,
  };
}

export function validateReviewText(rawText: string): { valid: boolean; text: string } {
  const trimmed = rawText.trim();
  return {
    valid: trimmed.length > 0,
    text: trimmed,
  };
}
