import fs from 'node:fs/promises';
import path from 'node:path';

export const DOCS_SECTIONS_DIR = path.resolve(process.cwd(), 'docs', 'sections');
export const DOCS_FILES_DIR = path.resolve(process.cwd(), 'docs', 'files');

export type DocHeading = {
  id: string;
  level: 2 | 3;
  text: string;
};

export type DocSectionItem = {
  slug: string;
  fileName: string;
  filePath: string;
  title: string;
  category: string;
  order: number;
  summary: string;
  rawMarkdown: string;
  body: string;
  headings: DocHeading[];
};

export type FileCodeAnalysis = {
  lineCount: number;
  isClientComponent: boolean;
  exports: string[];
  imports: string[];
  queryKeys: string[];
  apiEndpoints: string[];
};

export type FileDocDetail = {
  filePath: string;
  docFilePath: string;
  title: string;
  summary: string;
  hasCustomDoc: boolean;
  rawMarkdown: string;
  body: string;
  headings: DocHeading[];
  sourceCode: string;
  analysis: FileCodeAnalysis;
};

const SAFE_SLUG_REGEX = /^[a-z0-9-]+$/;

const ALLOWED_ROOT_FILES = new Set([
  'package.json',
  'next.config.ts',
  '.env.example',
  '.dockerignore',
  '.gitignore',
  'tsconfig.json',
  'tailwind.config.ts',
]);

function resolveSafeSectionPath(slug: string): string | null {
  if (!SAFE_SLUG_REGEX.test(slug)) return null;
  const resolved = path.resolve(DOCS_SECTIONS_DIR, `${slug}.md`);
  if (!resolved.startsWith(DOCS_SECTIONS_DIR + path.sep)) {
    return null;
  }
  return resolved;
}

export function normalizeProjectFilePath(rawPath: string): string | null {
  const cleaned = rawPath
    .trim()
    .replace(/^\/+/, '')
    .replace(/\\/g, '/');

  if (!cleaned || cleaned.includes('..') || cleaned.includes('\0')) {
    return null;
  }

  if (
    !/^(src\/[A-Za-z0-9_./()[\]-]+|docs\/sections\/[a-z0-9-]+\.md)$/.test(
      cleaned,
    ) &&
    !ALLOWED_ROOT_FILES.has(cleaned)
  ) {
    return null;
  }

  return cleaned;
}

function resolveSafeProjectSourcePath(normalizedPath: string): string | null {
  const rootDir = process.cwd();
  const resolved = path.resolve(rootDir, normalizedPath);
  if (normalizedPath.startsWith('src/')) {
    const srcRoot = path.resolve(rootDir, 'src') + path.sep;
    return resolved.startsWith(srcRoot) ? resolved : null;
  }
  if (normalizedPath.startsWith('docs/sections/')) {
    return resolved.startsWith(DOCS_SECTIONS_DIR + path.sep) ? resolved : null;
  }
  if (ALLOWED_ROOT_FILES.has(normalizedPath)) {
    return path.dirname(resolved) === rootDir ? resolved : null;
  }
  return null;
}

function resolveSafeFileDocPath(normalizedPath: string): {
  docFilePath: string;
  absolutePath: string;
} | null {
  const safeId = normalizedPath.replace(/\//g, '__');
  if (!/^[A-Za-z0-9_.\-()[\]]+$/.test(safeId) || safeId.includes('..')) {
    return null;
  }
  const absolutePath = path.resolve(DOCS_FILES_DIR, `${safeId}.md`);
  if (!absolutePath.startsWith(DOCS_FILES_DIR + path.sep)) {
    return null;
  }
  return {
    docFilePath: `docs/files/${safeId}.md`,
    absolutePath,
  };
}

export function slugifyHeading(text: string): string {
  const cleaned = text
    .trim()
    .toLowerCase()
    .replace(/[`*_~()[\]{}<>:.,!?/\\|"'«»]/g, '')
    .replace(/\s+/g, '-');
  return cleaned || 'section';
}

function extractHeadings(body: string): DocHeading[] {
  const headings: DocHeading[] = [];
  const used = new Map<string, number>();

  for (const line of body.split(/\r?\n/)) {
    const match = /^(#{2,3})\s+(.+?)\s*$/.exec(line);
    if (!match) continue;
    const level = match[1].length as 2 | 3;
    const text = match[2].trim();
    const base = slugifyHeading(text);
    const count = used.get(base) ?? 0;
    used.set(base, count + 1);
    const id = count === 0 ? base : `${base}-${count}`;
    headings.push({ id, level, text });
  }

  return headings;
}

function parseFrontmatter(raw: string): {
  meta: Record<string, string>;
  body: string;
} {
  const normalized = raw.replace(/^\uFEFF/, '');
  const fmMatch = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(normalized);
  if (!fmMatch) {
    return { meta: {}, body: normalized };
  }

  const meta: Record<string, string> = {};
  for (const line of fmMatch[1].split(/\r?\n/)) {
    const idx = line.indexOf(':');
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim();
    const val = line.slice(idx + 1).trim();
    if (key) meta[key] = val;
  }

  return { meta, body: fmMatch[2] };
}

function parseSectionFile(slug: string, raw: string): DocSectionItem {
  const { meta, body } = parseFrontmatter(raw);
  const firstH1 = /^#\s+(.+)$/m.exec(body)?.[1]?.trim();
  const title = meta.title || firstH1 || slug;
  const category = meta.category || 'عمومی';
  const parsedOrder = Number.parseInt(meta.order || '999', 10);
  const order = Number.isFinite(parsedOrder) ? parsedOrder : 999;
  const summary = meta.summary || '';

  return {
    slug,
    fileName: `${slug}.md`,
    filePath: `docs/sections/${slug}.md`,
    title,
    category,
    order,
    summary,
    rawMarkdown: raw,
    body,
    headings: extractHeadings(body),
  };
}

function analyzeSourceCode(sourceCode: string): FileCodeAnalysis {
  const lines = sourceCode.split(/\r?\n/);
  const firstLines = lines.slice(0, 5).join('\n');
  const isClientComponent = /['"]use client['"]/.test(firstLines);

  const exportsSet = new Set<string>();
  const exportRegex =
    /export\s+(?:default\s+)?(?:async\s+)?(?:function|const|class|type|interface|enum)\s+([A-Za-z0-9_]+)/g;
  let m: RegExpExecArray | null;
  while ((m = exportRegex.exec(sourceCode)) !== null) {
    exportsSet.add(m[1]);
  }
  if (/export\s+default\s+/.test(sourceCode) && exportsSet.size === 0) {
    exportsSet.add('default');
  }

  const importsSet = new Set<string>();
  const importRegex = /from\s+['"]([^'"]+)['"]/g;
  while ((m = importRegex.exec(sourceCode)) !== null) {
    importsSet.add(m[1]);
  }

  const queryKeysSet = new Set<string>();
  const qKeyRegex = /queryKey\s*:\s*\[([^\]]+)\]/g;
  while ((m = qKeyRegex.exec(sourceCode)) !== null) {
    queryKeysSet.add(`[${m[1].trim()}]`);
  }

  const endpointsSet = new Set<string>();
  const apiRegex = /['"`](\/(?:hotel|hotels|blog|config|user|finance|ticket|auth|token|api)[^'"`\s]*)/g;
  while ((m = apiRegex.exec(sourceCode)) !== null) {
    endpointsSet.add(m[1]);
  }

  return {
    lineCount: lines.length,
    isClientComponent,
    exports: Array.from(exportsSet).slice(0, 20),
    imports: Array.from(importsSet).slice(0, 25),
    queryKeys: Array.from(queryKeysSet).slice(0, 15),
    apiEndpoints: Array.from(endpointsSet).slice(0, 20),
  };
}

function buildAutoGeneratedFileMarkdown(
  normalizedPath: string,
  analysis: FileCodeAnalysis,
): string {
  const envBadge = analysis.isClientComponent
    ? 'کامپوننت کلاینت (`use client`)'
    : 'ماژول سمت سرور / اشتراکی';

  const exportsList =
    analysis.exports.length > 0
      ? analysis.exports.map((e) => `- \`${e}\``).join('\n')
      : '- خروجی مستقیم (`export default` یا ماژول استایل/پیکربندی)';

  const importsList =
    analysis.imports.length > 0
      ? analysis.imports.map((imp) => `- \`${imp}\``).join('\n')
      : '- بدون وابستگی خارجی';

  const querySection =
    analysis.queryKeys.length > 0
      ? `\n## کلیدهای کش React Query\n\n${analysis.queryKeys
          .map((q) => `- \`${q}\``)
          .join('\n')}\n`
      : '';

  const apiSection =
    analysis.apiEndpoints.length > 0
      ? `\n## اندپوینت‌ها و مسیرهای شبکه شناسایی‌شده\n\n${analysis.apiEndpoints
          .map((ep) => `- \`${ep}\``)
          .join('\n')}\n`
      : '';

  return `---
title: تشریح فایل ${normalizedPath}
summary: راهنمای ساختار کد، وابستگی‌ها و خروجی‌های فایل ${normalizedPath}
---

# تشریح کامل فایل \`${normalizedPath}\`

> این مستند به‌صورت خودکار از ساختار فعلی کد استخراج شده است. برای افزودن توضیحات دستی جزئی‌تر روی هر بلاک کد، روی دکمه **«ویرایش مستند این فایل»** در بالا کلیک کنید تا در فایل اختصاصی ذخیره شود.

## نمای کلی و نوع اجرا

- **نوع فایل:** ${envBadge}
- **تعداد خطوط:** ${analysis.lineCount} خط

## خروجی‌ها و نمادهای اکسپورت‌شده (Exports)

${exportsList}
${querySection}${apiSection}
## وابستگی‌ها و ایمپورت‌های اصلی (Imports)

${importsList}
`;
}

export async function listDocSections(): Promise<DocSectionItem[]> {
  try {
    const entries = await fs.readdir(DOCS_SECTIONS_DIR, { withFileTypes: true });
    const mdFiles = entries.filter(
      (entry) => entry.isFile() && entry.name.endsWith('.md'),
    );

    const sections: DocSectionItem[] = [];
    for (const file of mdFiles) {
      const slug = file.name.slice(0, -'.md'.length);
      const safePath = resolveSafeSectionPath(slug);
      if (!safePath) continue;
      const raw = await fs.readFile(safePath, 'utf8');
      sections.push(parseSectionFile(slug, raw));
    }

    return sections.sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug));
  } catch {
    return [];
  }
}

export async function saveDocSection(
  slug: string,
  rawMarkdown: string,
): Promise<DocSectionItem | null> {
  const safePath = resolveSafeSectionPath(slug);
  if (!safePath) return null;

  try {
    await fs.access(safePath);
  } catch {
    return null;
  }

  await fs.writeFile(safePath, rawMarkdown, 'utf8');
  return parseSectionFile(slug, rawMarkdown);
}

export async function getFileDetailDoc(
  rawPath: string,
): Promise<FileDocDetail | null> {
  const normalizedPath = normalizeProjectFilePath(rawPath);
  if (!normalizedPath) return null;

  const sourceAbsPath = resolveSafeProjectSourcePath(normalizedPath);
  const docTarget = resolveSafeFileDocPath(normalizedPath);
  if (!sourceAbsPath || !docTarget) return null;

  let sourceCode = '';
  try {
    sourceCode = await fs.readFile(sourceAbsPath, 'utf8');
  } catch {
    return null;
  }

  const analysis = analyzeSourceCode(sourceCode);

  let rawMarkdown = '';
  let hasCustomDoc = false;
  try {
    rawMarkdown = await fs.readFile(docTarget.absolutePath, 'utf8');
    hasCustomDoc = true;
  } catch {
    rawMarkdown = buildAutoGeneratedFileMarkdown(normalizedPath, analysis);
    hasCustomDoc = false;
  }

  const { meta, body } = parseFrontmatter(rawMarkdown);
  const firstH1 = /^#\s+(.+)$/m.exec(body)?.[1]?.trim();

  return {
    filePath: normalizedPath,
    docFilePath: docTarget.docFilePath,
    title: meta.title || firstH1 || normalizedPath,
    summary: meta.summary || '',
    hasCustomDoc,
    rawMarkdown,
    body,
    headings: extractHeadings(body),
    sourceCode,
    analysis,
  };
}

export async function saveFileDetailDoc(
  rawPath: string,
  rawMarkdown: string,
): Promise<FileDocDetail | null> {
  const normalizedPath = normalizeProjectFilePath(rawPath);
  if (!normalizedPath) return null;

  const sourceAbsPath = resolveSafeProjectSourcePath(normalizedPath);
  const docTarget = resolveSafeFileDocPath(normalizedPath);
  if (!sourceAbsPath || !docTarget) return null;

  try {
    await fs.access(sourceAbsPath);
  } catch {
    return null;
  }

  await fs.mkdir(DOCS_FILES_DIR, { recursive: true });
  await fs.writeFile(docTarget.absolutePath, rawMarkdown, 'utf8');

  return getFileDetailDoc(normalizedPath);
}
