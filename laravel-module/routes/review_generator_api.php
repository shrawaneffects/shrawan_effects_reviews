<?php

use App\Http\Controllers\Api\ReviewGeneratorController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Isolated Google Review Generator API Route
|--------------------------------------------------------------------------
| Include this file inside your existing routes/api.php:
|   require __DIR__ . '/review_generator_api.php';
|
| Endpoint URL: POST /api/reviews/generate
*/

Route::post('/reviews/generate', [ReviewGeneratorController::class, 'generate'])
    ->name('api.reviews.generate');
