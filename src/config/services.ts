export interface ServiceCategory {
  readonly id: 'web-development' | 'seo-digital-marketing';
  readonly label: string;
  readonly services: readonly string[];
}

export const SERVICE_CATEGORIES: readonly ServiceCategory[] = [
  {
    id: 'web-development',
    label: 'Web Development',
    services: [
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
    ],
  },
  {
    id: 'seo-digital-marketing',
    label: 'SEO & Digital Marketing',
    services: [
      'SEO',
      'GEO (Generative Engine Optimization)',
      'AIO (AI Optimization)',
      'Local SEO',
      'Blogging',
      'Content Optimization',
    ],
  },
] as const;

export const ALL_SERVICES: readonly string[] = SERVICE_CATEGORIES.flatMap(
  (category) => category.services
);

export function isValidService(value: string): boolean {
  return ALL_SERVICES.includes(value);
}
