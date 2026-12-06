import React from 'react';
import type { DocHeading } from '@/lib/docs-loader';

type InlineToken =
  | { type: 'text'; value: string }
  | { type: 'code'; value: string }
  | { type: 'bold'; value: string };

function tokenizeInline(text: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  const pattern = /(`[^`]+`|\*\*[^*]+\*\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: 'text', value: text.slice(lastIndex, match.index) });
    }
    const raw = match[0];
    if (raw.startsWith('`') && raw.endsWith('`')) {
      tokens.push({ type: 'code', value: raw.slice(1, -1) });
    } else if (raw.startsWith('**') && raw.endsWith('**')) {
      tokens.push({ type: 'bold', value: raw.slice(2, -2) });
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push({ type: 'text', value: text.slice(lastIndex) });
  }

  return tokens;
}

const ROOT_CONFIG_FILES = new Set([
  'package.json',
  'next.config.ts',
  '.env.example',
  '.dockerignore',
  '.gitignore',
  'tsconfig.json',
  'tailwind.config.ts',
]);

function extractClickableFilePath(tokenValue: string): string | null {
  const cleaned = tokenValue.trim().replace(/^\/+/, '');
  if (!cleaned || cleaned.endsWith('/') || cleaned.includes('*')) {
    return null;
  }
  if (ROOT_CONFIG_FILES.has(cleaned)) {
    return cleaned;
  }
  if (
    /^src\/[A-Za-z0-9_./()[\]-]+\.(ts|tsx|css|json|mjs)$/.test(cleaned)
  ) {
    return cleaned;
  }
  return null;
}

function renderInline(
  text: string,
  keyPrefix: string,
  onFileClick?: (filePath: string) => void,
  isDarkMode = false,
) {
  return tokenizeInline(text).map((token, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if (token.type === 'code') {
      const clickablePath = onFileClick
        ? extractClickableFilePath(token.value)
        : null;
      if (clickablePath && onFileClick) {
        return (
          <button
            key={key}
            type="button"
            dir="ltr"
            onClick={() => onFileClick(clickablePath)}
            title={`مشاهده توضیحات خط‌به‌خط و کد فایل ${clickablePath}`}
            className={`mx-0.5 inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono text-[13px] font-semibold underline underline-offset-2 transition-colors cursor-pointer ${
              isDarkMode
                ? 'bg-teal-950/80 text-teal-300 border border-teal-800 hover:bg-teal-900 hover:text-teal-200'
                : 'bg-teal-50 text-teal-800 border border-teal-300/80 hover:bg-teal-100 hover:text-teal-950'
            }`}
          >
            <span>{token.value}</span>
          </button>
        );
      }

      const isPathOrCode = /^[A-Za-z0-9_./:@[\]()-]+$/.test(token.value);
      return (
        <code
          key={key}
          dir={isPathOrCode ? 'ltr' : undefined}
          className={`mx-0.5 inline-block rounded px-1.5 py-0.5 font-mono text-[13px] font-medium border ${
            isDarkMode
              ? 'bg-slate-800 text-teal-300 border-slate-700'
              : 'bg-slate-100 text-teal-800 border-slate-200/80'
          }`}
        >
          {token.value}
        </code>
      );
    }
    if (token.type === 'bold') {
      return (
        <strong
          key={key}
          className={`font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}
        >
          {token.value}
        </strong>
      );
    }
    return <React.Fragment key={key}>{token.value}</React.Fragment>;
  });
}

type Props = {
  markdown: string;
  headings: DocHeading[];
  onFileClick?: (filePath: string) => void;
  isDarkMode?: boolean;
};

export function MarkdownRenderer({
  markdown,
  headings,
  onFileClick,
  isDarkMode = false,
}: Props) {
  const lines = markdown.split(/\r?\n/);
  const blocks: React.ReactNode[] = [];
  let headingCursor = 0;
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      i += 1;
      blocks.push(
        <pre
          key={`code-${i}`}
          dir="ltr"
          className="my-5 overflow-x-auto rounded-xl border border-slate-700/80 bg-slate-900 p-4 font-mono text-xs leading-6 text-slate-100 shadow-sm"
        >
          <code>{codeLines.join('\n')}</code>
        </pre>,
      );
      continue;
    }

    // Markdown table
    const nextLineTrimmed = lines[i + 1]?.trim() ?? '';
    const isTableSeparator =
      nextLineTrimmed.startsWith('|') &&
      nextLineTrimmed.endsWith('|') &&
      nextLineTrimmed.includes('-') &&
      nextLineTrimmed
        .split('')
        .every((ch) => ch === '|' || ch === '-' || ch === ':' || ch === ' ' || ch === '\t');
    if (trimmed.startsWith('|') && isTableSeparator) {
      const parseRow = (row: string) =>
        row
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((cell) => cell.trim());

      const headers = parseRow(lines[i]);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(parseRow(lines[i]));
        i += 1;
      }

      blocks.push(
        <div
          key={`table-${i}`}
          className={`my-5 overflow-x-auto rounded-xl border shadow-2xs ${
            isDarkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white'
          }`}
        >
          <table className="w-full border-collapse text-right text-sm">
            <thead
              className={`text-xs font-bold border-b ${
                isDarkMode
                  ? 'bg-slate-800/80 text-slate-200 border-slate-700'
                  : 'bg-slate-50 text-slate-700 border-slate-200'
              }`}
            >
              <tr>
                {headers.map((h, hIdx) => (
                  <th
                    key={hIdx}
                    className={`px-4 py-3 whitespace-nowrap ${
                      isDarkMode ? 'border-slate-700' : 'border-slate-200'
                    }`}
                  >
                    {renderInline(h, `th-${i}-${hIdx}`, onFileClick, isDarkMode)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody
              className={`divide-y ${
                isDarkMode
                  ? 'divide-slate-800 text-slate-300'
                  : 'divide-slate-100 text-slate-700'
              }`}
            >
              {rows.map((row, rIdx) => (
                <tr
                  key={rIdx}
                  className={`transition-colors ${
                    isDarkMode ? 'hover:bg-slate-800/40' : 'hover:bg-slate-50/70'
                  }`}
                >
                  {row.map((cell, cIdx) => (
                    <td key={cIdx} className="px-4 py-3 leading-7 align-top">
                      {renderInline(cell, `td-${i}-${rIdx}-${cIdx}`, onFileClick, isDarkMode)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    // Headings
    const hMatch = /^(#{1,3})\s+(.+?)\s*$/.exec(trimmed);
    if (hMatch) {
      const level = hMatch[1].length;
      const text = hMatch[2];
      if (level === 1) {
        blocks.push(
          <h1
            key={`h1-${i}`}
            className={`mb-4 text-2xl font-extrabold leading-tight ${
              isDarkMode ? 'text-white' : 'text-slate-900'
            }`}
          >
            {renderInline(text, `h1-${i}`, onFileClick, isDarkMode)}
          </h1>,
        );
      } else if (level === 2) {
        const headingMeta = headings[headingCursor];
        headingCursor += 1;
        blocks.push(
          <h2
            key={`h2-${i}`}
            id={headingMeta?.id}
            className={`mt-8 mb-3 scroll-mt-24 pb-2 text-lg font-bold border-b ${
              isDarkMode ? 'border-slate-800 text-white' : 'border-slate-200 text-slate-900'
            }`}
          >
            {renderInline(text, `h2-${i}`, onFileClick, isDarkMode)}
          </h2>,
        );
      } else {
        const headingMeta = headings[headingCursor];
        headingCursor += 1;
        blocks.push(
          <h3
            key={`h3-${i}`}
            id={headingMeta?.id}
            className={`mt-6 mb-2 scroll-mt-24 text-base font-bold ${
              isDarkMode ? 'text-slate-200' : 'text-slate-800'
            }`}
          >
            {renderInline(text, `h3-${i}`, onFileClick, isDarkMode)}
          </h3>,
        );
      }
      i += 1;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      blocks.push(
        <blockquote
          key={`quote-${i}`}
          className={`my-4 rounded-xl border px-4 py-3 text-sm leading-7 ${
            isDarkMode
              ? 'border-teal-800/80 bg-teal-950/60 text-teal-200'
              : 'border-teal-200 bg-teal-50/70 text-slate-700'
          }`}
        >
          {renderInline(quoteLines.join(' '), `quote-${i}`, onFileClick, isDarkMode)}
        </blockquote>,
      );
      continue;
    }

    // Unordered list
    if (/^[-*]\s+/.test(trimmed)) {
      const listItems: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        listItems.push(lines[i].trim().replace(/^[-*]\s+/, ''));
        i += 1;
      }
      blocks.push(
        <ul
          key={`ul-${i}`}
          className={`my-4 space-y-2 pr-5 list-disc text-sm leading-7 ${
            isDarkMode ? 'text-slate-300' : 'text-slate-700'
          }`}
        >
          {listItems.map((item, idx) => (
            <li key={idx}>{renderInline(item, `li-${i}-${idx}`, onFileClick, isDarkMode)}</li>
          ))}
        </ul>,
      );
      continue;
    }

    // Paragraph
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^(#{1,3}\s+|```|[-*]\s+|>\s?|\|)/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    if (paraLines.length > 0) {
      blocks.push(
        <p
          key={`p-${i}`}
          className={`my-3 text-sm leading-8 ${
            isDarkMode ? 'text-slate-300' : 'text-slate-700'
          }`}
        >
          {renderInline(paraLines.join(' '), `p-${i}`, onFileClick, isDarkMode)}
        </p>,
      );
    } else {
      i += 1;
    }
  }

  return <div className="space-y-1">{blocks}</div>;
}
