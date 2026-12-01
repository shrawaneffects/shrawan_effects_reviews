<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\GenerateReviewRequest;
use App\Services\ReviewGenerator\OpenAiReviewService;
use App\Services\ReviewGenerator\ReviewGenerationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\RateLimiter;

class ReviewGeneratorController extends Controller
{
    public function __construct(
        private readonly OpenAiReviewService $reviewService
    ) {
    }

    public function generate(GenerateReviewRequest $request): JsonResponse
    {
        $ip = $request->ip() ?: 'unknown';
        $ipHash = sha1($ip);
        $minuteKey = 'review-generator:min:' . $ipHash;
        $hourKey = 'review-generator:hr:' . $ipHash;
        $maxPerMinute = max(1, (int) config('review_generator.rate_limit_per_minute', 10));
        $maxPerHour = max($maxPerMinute, (int) config('review_generator.rate_limit_per_hour', 30));

        if (RateLimiter::tooManyAttempts($minuteKey, $maxPerMinute)) {
            $retryAfter = max(1, RateLimiter::availableIn($minuteKey));

            return $this->jsonResponse(
                ['error' => 'Too many review requests. Please wait a moment before trying again.'],
                429,
                ['Retry-After' => (string) $retryAfter]
            );
        }

        if (RateLimiter::tooManyAttempts($hourKey, $maxPerHour)) {
            $retryAfter = max(1, RateLimiter::availableIn($hourKey));

            return $this->jsonResponse(
                ['error' => 'Hourly request limit reached. Please try again later.'],
                429,
                ['Retry-After' => (string) $retryAfter]
            );
        }

        RateLimiter::hit($minuteKey, 60);
        RateLimiter::hit($hourKey, 3600);

        $validated = $request->validated();
        $service = trim((string) $validated['service']);
        $previousReview = isset($validated['previousReview'])
            ? trim((string) $validated['previousReview'])
            : '';

        try {
            $draft = $this->reviewService->generateDraft($service, $previousReview);

            return $this->jsonResponse([
                'review' => $draft,
                'service' => $service,
            ], 200);
        } catch (ReviewGenerationException $e) {
            return $this->jsonResponse(
                ['error' => $e->getMessage()],
                $e->httpStatus
            );
        } catch (\Throwable) {
            return $this->jsonResponse(
                ['error' => 'Unable to generate a review suggestion right now. Please try again.'],
                500
            );
        }
    }

    /**
     * @param array<string, mixed> $data
     * @param array<string, string> $extraHeaders
     */
    private function jsonResponse(array $data, int $status, array $extraHeaders = []): JsonResponse
    {
        return response()->json($data, $status, array_merge([
            'Cache-Control' => 'no-store',
            'X-Content-Type-Options' => 'nosniff',
            'X-Robots-Tag' => 'noindex, nofollow',
        ], $extraHeaders));
    }
}
