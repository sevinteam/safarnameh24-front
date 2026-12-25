import { cache } from 'react';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  DEFAULT_OG_IMAGE,
  SITE_NAME,
  SITE_URL,
  fetchBackendJson,
  safeDecode,
  toHttpsUrl,
} from '@/lib/seo';
import BlogArticleDetailHero from '@/components/landing/modules/tourism-magazine/BlogArticleDetailHero';
import BlogArticleDetailContent from '@/components/landing/modules/tourism-magazine/BlogArticleDetailContent';
import {
  formatDetailedPersianDateTime,
  formatNumericJalaliDate,
  normalizeBlogImageUrl,
} from '@/components/landing/modules/tourism-magazine/blogArticlesData';

export const dynamic = 'force-dynamic';

type Props = {
  params: Promise<{
    slug: string;
  }>;
};

type BackendAuthor =
  | string
  | {
      first_name?: string;
      last_name?: string;
      full_name?: string;
      name?: string;
    }
  | null;

type BackendSimilarArticle = {
  id?: number | string;
  title?: string;
  slug?: string;
  summary?: string;
  thumbnail?: string | null;
  image?: string | null;
  published_date?: string | null;
  published_date_jalali?: string | null;
  category?: { title?: string; slug?: string } | string | null;
};

type BackendFaqItem = {
  question?: string;
  answer?: string;
};

type BackendBlogSeoMeta = {
  title_tag?: string | null;
  description?: string | null;
  keywords?: string | null;
  focus_keyword?: string | null;
  canonical_url?: string | null;
  og_title?: string | null;
  og_description?: string | null;
  og_image?: string | null;
  og_image_alt?: string | null;
  twitter_title?: string | null;
  twitter_description?: string | null;
  twitter_image?: string | null;
  no_index?: boolean;
  no_follow?: boolean;
  schema_type?: 'Article' | 'BlogPosting' | 'NewsArticle' | 'HowTo' | string | null;
  breadcrumb_title?: string | null;
  sitemap_priority?: number | string | null;
  sitemap_changefreq?: string | null;
  faq_schema?: BackendFaqItem[] | null;
};

type BackendArticleDetail = {
  id?: number;
  title?: string;
  slug?: string;
  summary?: string;
  description?: string;
  body?: string | null;
  thumbnail?: string | null;
  image?: string | null;
  published_date?: string | null;
  published_date_jalali?: string | null;
  updated?: string | null;
  short_link?: string | null;
  view_count?: number | string;
  views?: number | string;
  author?: BackendAuthor;
  category?: { title?: string; slug?: string } | string | null;
  tags?: Array<string | { title?: string; name?: string }> | null;
  gallery?: Array<string | { image?: string; url?: string; caption?: string }> | null;
  video?: string | null;
  video_url?: string | null;
  video_poster?: string | null;
  reading_suggestion?: {
    id?: number | string;
    title?: string;
    slug?: string;
  } | null;
  similar_articles?: BackendSimilarArticle[] | null;
  seo_meta?: BackendBlogSeoMeta | null;
};

function resolveAuthorName(rawAuthor?: BackendAuthor): string | undefined {
  if (!rawAuthor) return undefined;
  if (typeof rawAuthor === 'string' && rawAuthor.trim()) return rawAuthor.trim();
  if (typeof rawAuthor === 'object') {
    const firstLast = [rawAuthor.first_name, rawAuthor.last_name]
      .filter((part): part is string => Boolean(part && part.trim()))
      .join(' ')
      .trim();
    if (firstLast) return firstLast;
    if (rawAuthor.full_name?.trim()) return rawAuthor.full_name.trim();
    if (rawAuthor.name?.trim()) return rawAuthor.name.trim();
  }
  return undefined;
}

function parseKeywords(
  rawKeywords?: string | null,
  focusKeyword?: string | null,
  tags?: string[],
): string[] {
  const fromSeo = rawKeywords
    ? rawKeywords
        .split(/[,،\n]+/)
        .map((item) => item.trim())
        .filter(Boolean)
    : [];
  const focus = focusKeyword?.trim() ? [focusKeyword.trim()] : [];
  return Array.from(new Set([...focus, ...fromSeo, ...(tags ?? [])]));
}

function extractTagStrings(
  rawTags?: BackendArticleDetail['tags'],
): string[] | undefined {
  if (!Array.isArray(rawTags)) return undefined;
  const list = rawTags
    .map((t) => (typeof t === 'string' ? t : t?.title || t?.name || ''))
    .map((t) => t.trim())
    .filter(Boolean);
  return list.length > 0 ? list : undefined;
}

function countPlainWords(htmlOrText?: string | null): number {
  if (!htmlOrText) return 0;
  const plain = htmlOrText.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  return plain ? plain.split(' ').length : 0;
}

function resolveSchemaType(raw?: string | null): string {
  const allowed = new Set(['Article', 'BlogPosting', 'NewsArticle', 'HowTo']);
  if (raw && allowed.has(raw)) return raw;
  return 'BlogPosting';
}

function truncateAtSmartBoundary(
  rawText: string,
  maxLength: number,
  options?: { preferSentence?: boolean; addEllipsis?: boolean },
): string {
  const cleaned = rawText
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (cleaned.length <= maxLength) return cleaned;

  const preferSentence = options?.preferSentence ?? false;
  const addEllipsis = options?.addEllipsis ?? true;

  if (preferSentence) {
    const window = cleaned.slice(0, maxLength + 1);
    const minSentenceLen = Math.floor(maxLength * 0.65);
    const sentenceMatches = Array.from(window.matchAll(/[.؟!](?=\s|$)/g));
    const lastSentence = sentenceMatches[sentenceMatches.length - 1];
    if (lastSentence?.index !== undefined && lastSentence.index + 1 >= minSentenceLen) {
      return window.slice(0, lastSentence.index + 1).trim();
    }
  }

  const limit = addEllipsis ? Math.max(10, maxLength - 1) : maxLength;
  const slice = cleaned.slice(0, limit + 1);
  const lastSpace = slice.lastIndexOf(' ');
  let cut = lastSpace > Math.floor(limit * 0.5) ? slice.slice(0, lastSpace) : cleaned.slice(0, limit);
  cut = cut.replace(/[\s،,؛;:—–-]+$/g, '').trim();
  cut = cut.replace(/\s+(و|در|به|از|با|تا|که|برای)$/g, '').trim();

  return addEllipsis ? `${cut}…` : cut;
}

function buildFallbackSeoTitle(articleTitle: string): string {
  const cleanTitle = articleTitle.replace(/\s+/g, ' ').trim();
  const brand = SITE_NAME.trim();
  const fullWithBrand = `${cleanTitle} | ${brand}`;
  if (fullWithBrand.length <= 65) return fullWithBrand;

  // Prefer natural Persian clause before semicolon / colon / em-dash if it fits nicely
  const clauseMatch = cleanTitle.match(/^([^؛:–—|]{28,56})[؛:–—|]/);
  if (clauseMatch?.[1]) {
    const clause = clauseMatch[1].trim();
    const clauseWithBrand = `${clause} | ${brand}`;
    if (clauseWithBrand.length <= 65) return clauseWithBrand;
    return clause;
  }

  if (cleanTitle.length <= 62) return cleanTitle;
  return truncateAtSmartBoundary(cleanTitle, 60, { addEllipsis: true });
}

function buildFallbackSeoDescription(rawSummary: string): string {
  return truncateAtSmartBoundary(rawSummary, 155, {
    preferSentence: true,
    addEllipsis: true,
  });
}

const fetchArticleWithSeo = cache(async function fetchArticleWithSeo(
  slug: string,
): Promise<{
  article: BackendArticleDetail | null;
  seo: BackendBlogSeoMeta | null;
}> {
  const decodedSlug = safeDecode(slug);
  const encodedSlug = encodeURIComponent(decodedSlug);
  const article = await fetchBackendJson<BackendArticleDetail>(
    `/blog/articles/${encodedSlug}/`,
    0,
    8000,
  );
  if (!article) {
    return { article: null, seo: null };
  }
  const seo =
    article.seo_meta ||
    (await fetchBackendJson<BackendBlogSeoMeta>(
      `/blog/articles/${encodedSlug}/seo/`,
      0,
      8000,
    ));
  return { article, seo };
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { article, seo } = await fetchArticleWithSeo(slug);

  if (!article || !article.title) {
    return {
      title: `مقاله یافت نشد | مجله گردشگری ${SITE_NAME}`,
      robots: { index: false, follow: false },
    };
  }

  const decodedSlug = safeDecode(slug);
  const canonicalUrl =
    seo?.canonical_url?.trim() || `${SITE_URL}/blog/${encodeURIComponent(decodedSlug)}`;

  const articleTitle = article.title.trim();
  const title = seo?.title_tag?.trim() || buildFallbackSeoTitle(articleTitle);

  const fallbackSummary =
    article.summary?.trim() ||
    article.description?.trim() ||
    `راهنمای جامع ${articleTitle} در مجله گردشگری ${SITE_NAME.trim()}.`;
  const description =
    seo?.description?.trim() || buildFallbackSeoDescription(fallbackSummary);

  const ogTitle = seo?.og_title?.trim() || title;
  const ogDescription = seo?.og_description?.trim() || description;
  const rawThumb = article.thumbnail || article.image || '';
  const ogImage =
    (seo?.og_image
      ? toHttpsUrl(normalizeBlogImageUrl(seo.og_image))
      : undefined) ||
    (rawThumb ? toHttpsUrl(normalizeBlogImageUrl(rawThumb)) : undefined) ||
    DEFAULT_OG_IMAGE;

  const twitterTitle = seo?.twitter_title?.trim() || ogTitle;
  const twitterDescription = seo?.twitter_description?.trim() || ogDescription;
  const twitterImage =
    (seo?.twitter_image
      ? toHttpsUrl(normalizeBlogImageUrl(seo.twitter_image))
      : undefined) || ogImage;

  const tagList = extractTagStrings(article.tags);
  const keywords = parseKeywords(seo?.keywords, seo?.focus_keyword, tagList);
  const authorName = resolveAuthorName(article.author);
  const rawCategory = article.category;
  const categoryTitle =
    (typeof rawCategory === 'object' && rawCategory?.title) ||
    (typeof rawCategory === 'string' && rawCategory) ||
    undefined;

  const shouldIndex = !seo?.no_index;
  const shouldFollow = !seo?.no_follow;

  return {
    title,
    description,
    ...(keywords.length > 0 ? { keywords } : {}),
    robots: {
      index: shouldIndex,
      follow: shouldFollow,
      googleBot: {
        index: shouldIndex,
        follow: shouldFollow,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
    alternates: {
      canonical: canonicalUrl,
      languages: {
        'fa-IR': canonicalUrl,
        'x-default': canonicalUrl,
      },
    },
    openGraph: {
      title: ogTitle,
      description: ogDescription,
      url: canonicalUrl,
      siteName: SITE_NAME,
      locale: 'fa_IR',
      type: 'article',
      ...(article.published_date ? { publishedTime: article.published_date } : {}),
      ...(article.updated || article.published_date
        ? { modifiedTime: article.updated || article.published_date || undefined }
        : {}),
      ...(authorName ? { authors: [authorName] } : {}),
      ...(categoryTitle ? { section: categoryTitle } : {}),
      ...(tagList ? { tags: tagList } : {}),
      images: [
        {
          url: ogImage,
          alt: seo?.og_image_alt?.trim() || articleTitle,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: twitterTitle,
      description: twitterDescription,
      images: [twitterImage],
    },
  };
}

export default async function BlogDetailPage({ params }: Props) {
  const { slug } = await params;
  const { article: backendArticle, seo } = await fetchArticleWithSeo(slug);

  if (!backendArticle || !backendArticle.title) {
    notFound();
  }

  const articleId =
    typeof backendArticle.id === 'number' && Number.isFinite(backendArticle.id)
      ? backendArticle.id
      : undefined;

  const title = backendArticle.title.trim();

  const rawCategory = backendArticle.category;
  const categoryTitle =
    (typeof rawCategory === 'object' && rawCategory?.title) ||
    (typeof rawCategory === 'string' && rawCategory) ||
    '';
  const categorySlug =
    (typeof rawCategory === 'object' && rawCategory?.slug) || '';

  const summary =
    backendArticle.summary?.trim() || backendArticle.description?.trim() || '';

  const bodyHtml =
    typeof backendArticle.body === 'string' && backendArticle.body.trim()
      ? backendArticle.body
      : undefined;

  const rawThumb = backendArticle.thumbnail || backendArticle.image || '';
  const imageUrl = rawThumb ? normalizeBlogImageUrl(rawThumb) : '';

  const dateStr =
    backendArticle.published_date_jalali || backendArticle.published_date
      ? formatDetailedPersianDateTime(
          backendArticle.published_date_jalali,
          backendArticle.published_date,
        )
      : '';

  const authorName = resolveAuthorName(backendArticle.author);
  const viewCount = backendArticle.view_count ?? backendArticle.views;
  const publishedDate = backendArticle.published_date || undefined;
  const modifiedDate = backendArticle.updated || publishedDate;
  const decodedSlug = safeDecode(slug);
  const canonicalUrl =
    seo?.canonical_url?.trim() || `${SITE_URL}/blog/${encodeURIComponent(decodedSlug)}`;
  const shareUrl = `${SITE_URL}/blog/${decodedSlug}`;

  const articleTags = extractTagStrings(backendArticle.tags);
  const keywords = parseKeywords(seo?.keywords, seo?.focus_keyword, articleTags);
  const wordCount = countPlainWords(bodyHtml || summary);

  const schemaImage =
    (seo?.og_image
      ? toHttpsUrl(normalizeBlogImageUrl(seo.og_image))
      : undefined) ||
    (imageUrl ? toHttpsUrl(imageUrl) : undefined);

  const breadcrumbItems: Array<Record<string, unknown>> = [
    { '@type': 'ListItem', position: 1, name: 'خانه', item: SITE_URL },
    {
      '@type': 'ListItem',
      position: 2,
      name: 'مجله گردشگری',
      item: `${SITE_URL}/blog`,
    },
  ];
  if (categoryTitle && categorySlug) {
    breadcrumbItems.push({
      '@type': 'ListItem',
      position: 3,
      name: categoryTitle,
      item: `${SITE_URL}/blog?category=${encodeURIComponent(categorySlug)}`,
    });
  }
  breadcrumbItems.push({
    '@type': 'ListItem',
    position: breadcrumbItems.length + 1,
    name: seo?.breadcrumb_title?.trim() || title,
    item: canonicalUrl,
  });

  const graphItems: Array<Record<string, unknown>> = [
    {
      '@type': resolveSchemaType(seo?.schema_type),
      '@id': `${canonicalUrl}#article`,
      headline: seo?.title_tag?.trim() || title,
      ...(seo?.description?.trim() || summary
        ? { description: seo?.description?.trim() || summary }
        : {}),
      inLanguage: 'fa-IR',
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': canonicalUrl,
      },
      ...(schemaImage ? { image: schemaImage } : {}),
      ...(publishedDate ? { datePublished: publishedDate } : {}),
      ...(modifiedDate ? { dateModified: modifiedDate } : {}),
      ...(categoryTitle ? { articleSection: categoryTitle } : {}),
      ...(keywords.length > 0 ? { keywords: keywords.join(', ') } : {}),
      ...(wordCount > 0 ? { wordCount } : {}),
      ...(authorName
        ? {
            author: {
              '@type': 'Person',
              name: authorName,
            },
          }
        : {}),
      publisher: {
        '@type': 'Organization',
        name: SITE_NAME,
        url: SITE_URL,
      },
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumbItems,
    },
  ];

  const validFaqs = Array.isArray(seo?.faq_schema)
    ? seo.faq_schema.filter((item) => item?.question?.trim() && item?.answer?.trim())
    : [];
  if (validFaqs.length > 0) {
    graphItems.push({
      '@type': 'FAQPage',
      mainEntity: validFaqs.map((item) => ({
        '@type': 'Question',
        name: item.question!.trim(),
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.answer!.trim(),
        },
      })),
    });
  }

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': graphItems,
  };

  const galleryImages = Array.isArray(backendArticle.gallery)
    ? backendArticle.gallery
        .map((g) => {
          const url = typeof g === 'string' ? g : g?.image || g?.url;
          return url ? normalizeBlogImageUrl(url) : '';
        })
        .filter(Boolean)
    : undefined;

  const videoUrl =
    backendArticle.video_url || backendArticle.video
      ? normalizeBlogImageUrl(backendArticle.video_url || backendArticle.video)
      : undefined;

  const videoPoster = backendArticle.video_poster
    ? normalizeBlogImageUrl(backendArticle.video_poster)
    : undefined;

  const readingSuggestion =
    backendArticle.reading_suggestion?.slug &&
    backendArticle.reading_suggestion?.title
      ? {
          title: backendArticle.reading_suggestion.title,
          slug: backendArticle.reading_suggestion.slug,
        }
      : undefined;

  const similarArticles = Array.isArray(backendArticle.similar_articles)
    ? backendArticle.similar_articles
        .filter((item) => item?.slug && item?.title && item.slug !== decodedSlug)
        .map((item, idx) => {
          const rawSimCat = item.category;
          const simCatTitle =
            (typeof rawSimCat === 'object' && rawSimCat?.title) ||
            (typeof rawSimCat === 'string' && rawSimCat) ||
            categoryTitle;
          const simCatSlug =
            (typeof rawSimCat === 'object' && rawSimCat?.slug) || categorySlug;
          return {
            id: String(item.id ?? item.slug ?? `sim-${idx}`),
            title: String(item.title),
            slug: String(item.slug),
            summary: item.summary?.trim() || '',
            image: item.thumbnail || item.image
              ? normalizeBlogImageUrl(item.thumbnail || item.image)
              : '',
            dateNumeric: formatNumericJalaliDate(
              item.published_date_jalali,
              item.published_date,
            ),
            categoryTitle: simCatTitle,
            categorySlug: simCatSlug,
          };
        })
    : undefined;

  return (
    <div className="w-full text-right" dir="rtl">
      <link
        rel="stylesheet"
        precedence="default"
        href="https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Baloo+Bhaijaan+2:wght@400;600;700&family=El+Messiri:wght@400;600;700&family=Gulzar&family=Harmattan:wght@400;700&family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=Lalezar&family=Markazi+Text:wght@400;600;700&family=Mirza:wght@400;600;700&family=Noto+Naskh+Arabic:wght@400;600;700&family=Noto+Sans+Arabic:wght@400;600;700&family=Readex+Pro:wght@400;600;700&family=Scheherazade+New:wght@400;700&family=Vazirmatn:wght@300;400;500;700;900&display=swap"
      />
      <link
        rel="stylesheet"
        precedence="default"
        href="https://cdn.jsdelivr.net/gh/rastikerdar/shabnam-font@v5.0.1/dist/font-face.css"
      />
      <link
        rel="stylesheet"
        precedence="default"
        href="https://cdn.jsdelivr.net/gh/rastikerdar/sahel-font@v3.4.0/dist/font-face.css"
      />
      <link
        rel="stylesheet"
        precedence="default"
        href="https://cdn.jsdelivr.net/gh/rastikerdar/samim-font@v4.0.5/dist/font-face.css"
      />
      <link
        rel="stylesheet"
        precedence="default"
        href="https://cdn.jsdelivr.net/gh/rastikerdar/parastoo-font@v1.0.0-alpha5/dist/font-face.css"
      />
      <link
        rel="stylesheet"
        precedence="default"
        href="https://cdn.jsdelivr.net/gh/rastikerdar/tanha-font@v0.10/dist/font-face.css"
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <BlogArticleDetailHero
        articleId={articleId}
        articleSlug={decodedSlug}
        title={title}
        categoryTitle={categoryTitle}
        categorySlug={categorySlug}
        summary={summary}
        imageUrl={imageUrl}
        dateStr={dateStr}
        publishedDate={publishedDate}
        authorName={authorName}
        viewCount={viewCount}
        shareUrl={shareUrl}
        shortLink={backendArticle.short_link || undefined}
      />

      <BlogArticleDetailContent
        articleSlug={decodedSlug}
        title={title}
        categoryTitle={categoryTitle}
        categorySlug={categorySlug}
        summary={summary}
        bodyHtml={bodyHtml}
        imageUrl={imageUrl}
        tags={articleTags}
        galleryImages={galleryImages}
        videoUrl={videoUrl}
        videoPoster={videoPoster}
        readingSuggestionItem={readingSuggestion}
        similarArticlesFromApi={similarArticles}
      />
    </div>
  );
}
