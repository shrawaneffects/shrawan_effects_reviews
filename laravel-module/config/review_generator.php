<?php

return [
    'openai_api_key' => env('OPENAI_API_KEY', ''),
    'openai_model' => env('OPENAI_MODEL', 'gpt-4o-mini'),
    'openai_base_url' => rtrim((string) env('OPENAI_API_BASE_URL', 'https://api.openai.com/v1'), '/'),
    'rate_limit_per_minute' => (int) env('REVIEW_RATE_LIMIT_MAX', 10),
    'rate_limit_per_hour' => (int) env('REVIEW_HOURLY_LIMIT_MAX', 30),
    'timeout_seconds' => (int) env('REVIEW_OPENAI_TIMEOUT', 15),
];
