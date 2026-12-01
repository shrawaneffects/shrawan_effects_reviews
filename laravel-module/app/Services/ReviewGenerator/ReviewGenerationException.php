<?php

namespace App\Services\ReviewGenerator;

use RuntimeException;

class ReviewGenerationException extends RuntimeException
{
    public function __construct(
        string $message,
        public readonly int $httpStatus = 500
    ) {
        parent::__construct($message);
    }
}
