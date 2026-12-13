import type { MetadataRoute } from 'next';

// /robots.txt. The vendor portal is private: crawlers are blocked in every environment.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', disallow: '/' } };
}
