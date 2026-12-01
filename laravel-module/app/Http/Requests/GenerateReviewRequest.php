<?php

namespace App\Http\Requests;

use App\Services\ReviewGenerator\ReviewServiceCatalog;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Validation\Rule;

class GenerateReviewRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'service' => [
                'required',
                'string',
                Rule::in(ReviewServiceCatalog::all()),
            ],
            'locale' => [
                'nullable',
                'string',
                Rule::in(['en']),
            ],
            'previousReview' => [
                'nullable',
                'string',
                'max:200',
            ],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'service.required' => 'Please select the service you received.',
            'service.in' => 'Please select a valid service from the list.',
            'locale.in' => 'Only English (en) is currently supported.',
        ];
    }

    protected function failedValidation(Validator $validator): void
    {
        $firstError = $validator->errors()->first() ?: 'Invalid request.';

        throw new HttpResponseException(
            response()->json(['error' => $firstError], 422, [
                'Cache-Control' => 'no-store',
                'X-Content-Type-Options' => 'nosniff',
                'X-Robots-Tag' => 'noindex, nofollow',
            ])
        );
    }
}
