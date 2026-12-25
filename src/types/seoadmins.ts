export type ProbeResult = {
  path: string;
  host: string;
  status: number;
  location?: string | null;
  xRobotsTag?: string | null;
  title?: string | null;
  description?: string | null;
  metaRobots?: string | null;
  canonical?: string | null;
  hreflangs: string[];
  schemaTypes: string[];
  rawSchemas: unknown[];
  latencyMs: number;
  h1Count?: number;
  h2Count?: number;
  ssrBlogLinksCount?: number;
  verdict: 'indexable' | 'noindex' | 'redirect' | 'not_found' | 'error';
  notes: string;
};

export type SeoAuditIssue = {
  id: string;
  severity: 'pass' | 'warning' | 'critical';
  category: 'indexing' | 'redirects' | 'metadata' | 'content' | 'sitemaps';
  fixStatus: 'fixed' | 'action_needed' | 'monitoring';
  employerTitle: string;
  employerSummary: string;
  employerImpact: string;
  devTitle: string;
  devDetails: string;
  filePaths: string[];
  affectedUrls: string[];
  metricLabel: string;
};

export type CityCoverageRow = {
  slug: string;
  name: string;
  province: string;
  hotelsCount: number;
  inPopularList: boolean;
  hasImage: boolean;
  hasPersianName: boolean;
  backendSeoStatus: 'configured' | 'fallback' | 'noindex';
  hasTitleTag: boolean;
  hasDescription: boolean;
  hasOgImage: boolean;
  hasFaqs: boolean;
  canonicalUrl: string;
};

export type HotelSampleSeoRow = {
  slug: string;
  name: string;
  citySlug: string;
  cityName: string;
  stars: number;
  hasImage: boolean;
  hasPersianName: boolean;
  hasSeoEndpoint: boolean;
  hasTitleTag: boolean;
  hasDescription: boolean;
  hasCanonical: boolean;
  hasFaqs: boolean;
  url: string;
};

export type BlogArticleSeoRow = {
  slug: string;
  title: string;
  categoryTitle: string;
  hasImage: boolean;
  hasSeoMeta: boolean;
  hasTitleTag: boolean;
  hasDescription: boolean;
  hasFocusKeyword: boolean;
  hasCanonical: boolean;
  hasFaqSchema: boolean;
  noIndex: boolean;
  schemaType: string;
  sitemapPriority: number;
  url: string;
};

export type SeoGapItem = {
  id: string;
  title: string;
  category: 'technical' | 'content' | 'schema' | 'crawl_budget' | 'performance';
  status: 'missing' | 'incomplete' | 'optimized';
  priority: 'critical' | 'high' | 'medium';
  whatIsMissing: string;
  whyItMatters: string;
  howToFix: string;
  codeSnippet?: string;
  affectedUrls?: string[];
  fileTarget?: string;
};

export type SeoAuditReport = {
  generatedAt: string;
  durationMs: number;
  cached: boolean;
  environment: {
    nodeEnv: string;
    isIndexableEnv: boolean;
    siteUrl: string;
    backendUrl: string;
  };
  summary: {
    healthScore: number;
    totalCities: number;
    totalHotels: number;
    configuredCitySeoCount: number;
    sampledHotelsCount: number;
    sampledHotelsWithSeo: number;
    hotelsMissingImage: number;
    nonPersianCities: number;
    nonPersianHotels: number;
    totalBlogArticles: number;
    blogArticlesWithSeo: number;
    blogArticlesMissingImage: number;
    blogArticlesNoIndex: number;
    blogHomeSeoConfigured: boolean;
    blogStoryCategoriesCount: number;
    blogStorySlidesCount: number;
    blogStoryVideoSlidesCount: number;
    blogStoryLinkedHotelsCount: number;
    criticalCount: number;
    warningCount: number;
    passCount: number;
    totalGapsCount: number;
    criticalGapsCount: number;
  };
  domainChecks: {
    prodIndexable: boolean;
    devNoIndexHeader: boolean;
    devRobotsOk: boolean;
    prodRobotsOk: boolean;
    citySitemapCount: number;
    hotelSitemapCount: number;
    pagesSitemapCount: number;
    imagesSitemapCount: number;
    blogSitemapCount: number;
  };
  charts: {
    hotelsByCity: Array<{ slug: string; city: string; count: number }>;
    hotelsByStars: Array<{ stars: number; label: string; count: number }>;
    seoCoverage: Array<{ metric: string; configured: number; fallback: number; missing: number }>;
    issuesBreakdown: Array<{ name: string; key: string; value: number }>;
  };
  slugProbes: ProbeResult[];
  issues: SeoAuditIssue[];
  gaps: SeoGapItem[];
  cities: CityCoverageRow[];
  sampledHotels: HotelSampleSeoRow[];
  blogArticles: BlogArticleSeoRow[];
};
