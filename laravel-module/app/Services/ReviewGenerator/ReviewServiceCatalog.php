<?php

namespace App\Services\ReviewGenerator;

final class ReviewServiceCatalog
{
    /**
     * @return array<int, string>
     */
    public static function all(): array
    {
        return [
            // Web Development
            'Website Development',
            'Custom Web Application Development',
            'Core PHP Development',
            'Laravel Development',
            'React.js Development',
            'Next.js Development',
            'Django Development',
            'WordPress Development',
            'Website Design',
            'MySQL Database Development',
            'PostgreSQL Database Development',
            // SEO & Digital Marketing
            'SEO',
            'GEO (Generative Engine Optimization)',
            'AIO (AI Optimization)',
            'Local SEO',
            'Blogging',
            'Content Optimization',
        ];
    }

    public static function isValid(string $service): bool
    {
        return in_array(trim($service), self::all(), true);
    }
}
