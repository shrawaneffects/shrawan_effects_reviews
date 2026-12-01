import { SITE_CONFIG } from '@/config/site';

export interface GenerateReviewResponse {
  review: string;
  service: string;
}

export class ReviewApiError extends Error {
  readonly status: number;

  constructor(message: string, status = 500) {
    super(message);
    this.name = 'ReviewApiError';
    this.status = status;
  }
}

export async function requestReviewSuggestion(
  service: string,
  options?: { previousReview?: string; signal?: AbortSignal }
): Promise<GenerateReviewResponse> {
  let response: Response;

  try {
    response = await fetch(SITE_CONFIG.apiGenerateEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        service,
        locale: 'en',
        ...(options?.previousReview ? { previousReview: options.previousReview } : {}),
      }),
      signal: options?.signal,
    });
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw err;
    }
    throw new ReviewApiError(
      'Unable to connect right now. Please check your internet connection and try again.',
      0
    );
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    throw new ReviewApiError(
      'We received an unexpected response. Please try again in a moment.',
      response.status
    );
  }

  const data = payload as Record<string, unknown> | null;

  if (!response.ok) {
    const serverMessage =
      typeof data?.error === 'string' && data.error.trim().length > 0
        ? data.error.trim()
        : response.status === 429
          ? 'Too many requests. Please wait a moment before generating another review.'
          : 'Unable to generate a review suggestion right now. Please try again.';
    throw new ReviewApiError(serverMessage, response.status);
  }

  const reviewText = typeof data?.review === 'string' ? data.review.trim() : '';
  if (!reviewText) {
    throw new ReviewApiError(
      'No review suggestion was returned. Please try again.',
      502
    );
  }

  return {
    review: reviewText,
    service: typeof data?.service === 'string' ? data.service : service,
  };
}
