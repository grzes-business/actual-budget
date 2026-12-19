import type { theme as themeTokens } from '@actual-app/components/theme';

/**
 * Custom theme utilities: fetch, validation, and storage helpers.
 */

export const BASE_THEME_OPTIONS = [
  'light',
  'dark',
  'midnight',
  'graphite',
  'paper',
] as const;
export type BaseTheme = (typeof BASE_THEME_OPTIONS)[number];

export function isBaseTheme(value: string): value is BaseTheme {
  return (BASE_THEME_OPTIONS as readonly string[]).includes(value);
}

export type CatalogTheme = {
  name: string;
  repo: string;
  colors?: string[];
  mode: 'dark' | 'light';
};

export type InstalledTheme = {
  id: string;
  name: string;
  repo: string;
  cssContent: string; // CSS content stored when theme is installed (required)
  baseTheme?: BaseTheme; // Which built-in theme to use as base (defaults to contextual theme)
};

/**
 * Safely extract the owner from a GitHub repo string.
 * Handles malformed repo strings by returning "Unknown" when owner cannot be determined.
 */
export function extractRepoOwner(repo: string): string {
  if (!repo || typeof repo !== 'string' || !repo.includes('/')) {
    return 'Unknown';
  }
  const parts = repo.split('/');
  const owner = parts[0]?.trim();
  return owner || 'Unknown';
}

/**
 * Normalize a GitHub repo identifier to a full GitHub URL.
 * Accepts "owner/repo" format.
 * Returns "https://github.com/owner/repo".
 * @throws {Error} If repo is invalid or missing owner/repo.
 */
export function normalizeGitHubRepo(repo: string): string {
  const trimmed = repo.trim();
  if (!trimmed.includes('/')) {
    throw new Error('Invalid repo: must be in "owner/repo" format');
  }

  const parts = trimmed.split('/');
  const owner = parts[0]?.trim();
  const repoName = parts[1]?.trim();

  if (!owner || !repoName) {
    throw new Error('Invalid repo: must include both owner and repo name');
  }

  return `https://github.com/${owner}/${repoName}`;
}

/**
 * Try fetching actual.css from main branch.
 */
export function fetchThemeCss(repo: string): Promise<string> {
  const url = new URL(
    `https://raw.githubusercontent.com/${repo}/refs/heads/main/actual.css`,
  );
  url.searchParams.set('v', Date.now().toString());

  return fetchDirectCss(url.toString());
}

/**
 * Fetch CSS from a direct URL (not a GitHub repo).
 */
export async function fetchDirectCss(url: string): Promise<string> {
  const response = await fetch(url, { cache: 'no-store' });
  if (!response.ok) {
    throw new Error(
      `Failed to fetch CSS from ${url}: ${response.status} ${response.statusText}`,
    );
  }
  return response.text();
}

/** Strip surrounding single or double quotes from a string. */
function stripQuotes(s: string): string {
  const t = s.trim();
  if (
    (t.startsWith("'") && t.endsWith("'")) ||
    (t.startsWith('"') && t.endsWith('"'))
  ) {
    return t.slice(1, -1).trim();
  }
  return t;
}

/**
 * Validate a font-family value for a --font-* CSS variable.
 *
 * Any font name is allowed — referencing a font the user doesn't have
 * installed simply triggers the browser's normal fallback behaviour
 * (no network requests). The only things we block are function calls
 * (url(), expression(), etc.) because those could load external resources
 * or execute expressions.
 *
 * Quoted or unquoted font names are both accepted.
 *
 * Examples of accepted values:
 *   Georgia, serif
 *   'Fira Code', monospace
 *   "My Theme Font", sans-serif
 */
function validateFontFamilyValue(value: string, property: string): void {
  const trimmed = value.trim();
  if (!trimmed) {
    throw new Error(
      `Invalid font-family value for "${property}": value must not be empty.`,
    );
  }

  // Split on commas, then validate each font name
  const families = trimmed.split(',');

  for (const raw of families) {
    const name = stripQuotes(raw);

    if (!name) {
      throw new Error(
        `Invalid font-family value for "${property}": empty font name in comma-separated list.`,
      );
    }

    // Reject anything that looks like a function call (url(), expression(), etc.)
    if (/\(/.test(name)) {
      throw new Error(
        `Invalid font-family value for "${property}": function calls are not allowed. Only font names are permitted.`,
      );
    }
  }
}

/** Only var(--custom-property-name) is allowed; no fallbacks. Variable name: -- then [a-zA-Z0-9_-]+ (no trailing dash). */
const VAR_ONLY_PATTERN = /^var\s*\(\s*(--[a-zA-Z0-9_-]+)\s*\)$/i;

function isValidSimpleVarValue(value: string): boolean {
  const m = value.trim().match(VAR_ONLY_PATTERN);
  if (!m) return false;
  const name = m[1];
  return name !== '--' && !name.endsWith('-');
}

// Allowlist of safe single CSS values.
// 1. Hex colors: #RGB, #RRGGBB, or #RRGGBBAA (3, 6, or 8 hex digits)
const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{3}([0-9a-fA-F]{3})?([0-9a-fA-F]{2})?$/;
// 2. RGB/RGBA functions: rgb(...) or rgba(...) with simple numeric/percentage values
const RGB_RGBA_PATTERN =
  /^rgba?\(\s*\d+%?\s*,\s*\d+%?\s*,\s*\d+%?\s*(,\s*[\d.]+)?\s*\)$/;
// 3. HSL/HSLA functions: hsl(...) or hsla(...) with simple numeric/percentage values
const HSL_HSLA_PATTERN =
  /^hsla?\(\s*\d+\s*,\s*\d+%\s*,\s*\d+%\s*(,\s*[\d.]+)?\s*\)$/;
// 4. Length values with units: number (including decimals) followed by valid CSS unit
const LENGTH_PATTERN =
  /^(\d+\.?\d*|\d*\.\d+)(px|em|rem|%|vh|vw|vmin|vmax|cm|mm|in|pt|pc|ex|ch)$/;
// 5. Unitless numbers (integers or decimals)
const NUMBER_PATTERN = /^(\d+\.?\d*|\d*\.\d+)$/;
// 6. CSS keywords: common safe keywords
const KEYWORD_PATTERN =
  /^(inherit|initial|unset|revert|transparent|none|auto|normal)$/i;

function isAllowedSimpleValue(value: string): boolean {
  return (
    isValidSimpleVarValue(value) ||
    HEX_COLOR_PATTERN.test(value) ||
    RGB_RGBA_PATTERN.test(value) ||
    HSL_HSLA_PATTERN.test(value) ||
    LENGTH_PATTERN.test(value) ||
    NUMBER_PATTERN.test(value) ||
    KEYWORD_PATTERN.test(value)
  );
}

/**
 * Layout tokens (radius, card border/shadow, table header type) take
 * shorthand values such as `1px solid var(--color-tableBorder)` or
 * `0 1px 2px #9594a8`, so they accept a list of simple values instead of one.
 */
export const LAYOUT_TOKEN_PROPERTIES = [
  '--radius',
  '--radius-sm',
  '--shadow-card',
  '--border-card',
  '--table-header-transform',
  '--table-header-size',
  '--table-header-tracking',
] as const;

const LAYOUT_KEYWORD_PATTERN =
  /^(solid|dashed|dotted|double|inset|uppercase|lowercase|capitalize)$/i;

function isLayoutTokenProperty(property: string): boolean {
  return (LAYOUT_TOKEN_PROPERTIES as readonly string[]).includes(property);
}

/** Split a value on top-level commas and whitespace, keeping rgb(...)/var(...) intact. */
function splitShorthandValue(value: string): string[] | null {
  const parts: string[] = [];
  let depth = 0;
  let current = '';
  for (const char of value) {
    if (char === '(') depth++;
    if (char === ')') depth--;
    if (depth < 0) return null;
    if (depth === 0 && (char === ',' || /\s/.test(char))) {
      if (current) parts.push(current);
      current = '';
      continue;
    }
    current += char;
  }
  if (depth !== 0) return null;
  if (current) parts.push(current);
  return parts;
}

function isAllowedLayoutValue(value: string): boolean {
  const parts = splitShorthandValue(value);
  if (!parts || parts.length === 0) return false;
  return parts.every(part => {
    const unsigned = part.startsWith('-') ? part.slice(1) : part;
    if (unsigned !== part) {
      return LENGTH_PATTERN.test(unsigned) || NUMBER_PATTERN.test(unsigned);
    }
    return isAllowedSimpleValue(part) || LAYOUT_KEYWORD_PATTERN.test(part);
  });
}

/**
 * Validate that a CSS property value only contains allowed content (allowlist approach).
 * Allows: colors (hex, rgb/rgba, hsl/hsla), lengths, numbers, keywords, and var(--name) only (no fallbacks).
 * Font properties (--font-*) are validated against a safe font family allowlist instead.
 * Layout tokens accept shorthand lists of those values (see LAYOUT_TOKEN_PROPERTIES).
 */
function validatePropertyValue(value: string, property: string): void {
  // Font properties use a dedicated validator that accepts any font name
  // but rejects function calls (url(), expression(), etc.).
  if (/^--font-/i.test(property)) {
    validateFontFamilyValue(value, property);
    return;
  }
  if (!value || value.length === 0) {
    return; // Empty values are allowed
  }

  const trimmedValue = value.trim();

  if (isAllowedSimpleValue(trimmedValue)) {
    return;
  }

  if (isLayoutTokenProperty(property) && isAllowedLayoutValue(trimmedValue)) {
    return;
  }

  // If none of the allowlist patterns match, reject the value
  throw new Error(
    `Invalid value "${trimmedValue}" for property "${property}". Only simple CSS values are allowed (colors, lengths, numbers, keywords, or var(--name)). Other functions, URLs, and complex constructs are not permitted.`,
  );
}

// ─── @font-face validation ──────────────────────────────────────────────────

/** Maximum size of a single base64-encoded font (bytes of decoded data). 2 MB. */
export const MAX_FONT_FILE_SIZE = 2 * 1024 * 1024;

/** Maximum total size of all embedded font data across all @font-face blocks. 10 MB. */
export const MAX_TOTAL_FONT_SIZE = 10 * 1024 * 1024;

/** Per-font-file fetch timeout so a hung font host can't stall theme install. */
const FONT_FETCH_TIMEOUT_MS = 15_000;

/**
 * Extract @font-face blocks from CSS. Returns the blocks and the remaining CSS.
 * Only matches top-level @font-face blocks (not nested inside other rules).
 */
function extractFontFaceBlocks(css: string): {
  fontFaceBlocks: string[];
  remaining: string;
} {
  const fontFaceBlocks: string[] = [];
  let remaining = css;

  // Extract @font-face { ... } blocks one at a time using indexOf-based
  // parsing. Each iteration removes the matched block from `remaining`.
  for (;;) {
    const atIdx = remaining.indexOf('@font-face');
    if (atIdx === -1) break;

    const openBrace = remaining.indexOf('{', atIdx);
    if (openBrace === -1) break;

    const closeBrace = remaining.indexOf('}', openBrace + 1);
    if (closeBrace === -1) break;

    fontFaceBlocks.push(remaining.substring(openBrace + 1, closeBrace).trim());
    remaining =
      remaining.substring(0, atIdx) + remaining.substring(closeBrace + 1);
  }

  return { fontFaceBlocks, remaining: remaining.trim() };
}

/**
 * Validate @font-face blocks: only data: URIs allowed (no remote URLs).
 * Enforces size limits to prevent DoS.
 */
function validateFontFaceBlocks(fontFaceBlocks: string[]): void {
  let totalSize = 0;
  // Match url() with quoted or unquoted content. Quoted URLs use a non-greedy
  // match up to the closing quote; unquoted URLs match non-whitespace/non-paren.
  const urlRegex = /url\(\s*(?:'([^']*)'|"([^"]*)"|([^'")\s]+))\s*\)/g;

  for (const block of fontFaceBlocks) {
    urlRegex.lastIndex = 0;
    let match;
    while ((match = urlRegex.exec(block)) !== null) {
      const uri = (match[1] ?? match[2] ?? match[3]).trim();
      if (!uri.startsWith('data:')) {
        throw new Error(
          'Invalid font src: only data: URIs are allowed in @font-face. ' +
            'Remote URLs (http/https) are not permitted to protect user privacy. ' +
            'Font files are automatically embedded when installing from GitHub.',
        );
      }
      // Estimate decoded size from base64 content
      const base64Match = uri.match(/;base64,(.+)$/);
      if (base64Match) {
        const size = Math.ceil((base64Match[1].length * 3) / 4);
        if (size > MAX_FONT_FILE_SIZE) {
          throw new Error(
            `Font file exceeds maximum size of ${MAX_FONT_FILE_SIZE / 1024 / 1024}MB.`,
          );
        }
        totalSize += size;
      }
    }
  }

  if (totalSize > MAX_TOTAL_FONT_SIZE) {
    throw new Error(
      `Total embedded font data exceeds maximum of ${MAX_TOTAL_FONT_SIZE / 1024 / 1024}MB.`,
    );
  }
}

/**
 * Split CSS declarations by semicolons, but respect quoted strings and url() contents.
 * This is needed because data: URIs contain semicolons (e.g., "data:font/woff2;base64,...").
 */
function splitDeclarations(content: string): string[] {
  const declarations: string[] = [];
  let start = 0;
  let inSingleQuote = false;
  let inDoubleQuote = false;
  let parenDepth = 0;

  for (let i = 0; i < content.length; i++) {
    const ch = content[i];

    if (ch === "'" && !inDoubleQuote && parenDepth === 0) {
      inSingleQuote = !inSingleQuote;
    } else if (ch === '"' && !inSingleQuote && parenDepth === 0) {
      inDoubleQuote = !inDoubleQuote;
    } else if (ch === '(' && !inSingleQuote && !inDoubleQuote) {
      parenDepth++;
    } else if (
      ch === ')' &&
      !inSingleQuote &&
      !inDoubleQuote &&
      parenDepth > 0
    ) {
      parenDepth--;
    }

    if (ch === ';' && !inSingleQuote && !inDoubleQuote && parenDepth === 0) {
      const trimmed = content.substring(start, i).trim();
      if (trimmed) declarations.push(trimmed);
      start = i + 1;
    }
  }

  const trimmed = content.substring(start).trim();
  if (trimmed) declarations.push(trimmed);

  return declarations;
}

// ─── :root block validation ─────────────────────────────────────────────────

/**
 * Validate the content inside a :root { ... } block.
 * Only CSS custom properties (--*) with safe values are allowed.
 */
function validateRootContent(rootContent: string): void {
  // Check for forbidden at-rules inside :root
  if (/@[a-z-]+/i.test(rootContent)) {
    throw new Error(
      'Theme CSS contains forbidden at-rules (@import, @media, @keyframes, etc.). Only CSS variable declarations are allowed inside :root { ... }.',
    );
  }

  // Check for nested blocks
  if (/\{/.test(rootContent)) {
    throw new Error(
      'Theme CSS contains nested blocks or additional selectors. Only CSS variable declarations are allowed inside :root { ... }.',
    );
  }

  for (const decl of splitDeclarations(rootContent)) {
    const colonIndex = decl.indexOf(':');
    if (colonIndex === -1) {
      throw new Error(`Invalid CSS declaration: "${decl}"`);
    }

    const property = decl.substring(0, colonIndex).trim();

    // Property must start with --
    if (!property.startsWith('--')) {
      throw new Error(
        `Invalid property "${property}". Only CSS custom properties (starting with --) are allowed.`,
      );
    }

    // Validate property name format
    // CSS custom property names must:
    // - Start with --
    // - Not be empty (not just --)
    // - Not end with a dash
    // - Contain only valid characters (letters, digits, underscore, dash, but not at start/end positions)
    if (property === '--' || property === '-') {
      throw new Error(
        `Invalid property "${property}". Property name cannot be empty or contain only dashes.`,
      );
    }

    // Check for invalid characters in property name (no brackets, spaces, special chars except dash/underscore)
    // Property name after -- should only contain: letters, digits, underscore, and dashes (not consecutive dashes at start/end)
    const propertyNameAfterDashes = property.substring(2);
    if (propertyNameAfterDashes.length === 0) {
      throw new Error(
        `Invalid property "${property}". Property name cannot be empty after "--".`,
      );
    }

    // Check for invalid characters (no brackets, no special characters except underscore and dash)
    if (!/^[a-zA-Z0-9_-]+$/.test(propertyNameAfterDashes)) {
      throw new Error(
        `Invalid property "${property}". Property name contains invalid characters. Only letters, digits, underscores, and dashes are allowed.`,
      );
    }

    // Check that property doesn't end with a dash (after the -- prefix)
    if (property.endsWith('-')) {
      throw new Error(
        `Invalid property "${property}". Property name cannot end with a dash.`,
      );
    }

    // Extract and validate the value
    const value = decl.substring(colonIndex + 1).trim();
    validatePropertyValue(value, property);
  }
}

// ─── Main validation entry point ────────────────────────────────────────────

/**
 * Validate theme CSS. Accepts:
 * 1. Optional @font-face blocks (with data: URI fonts only)
 * 2. Exactly one :root { ... } block with CSS variable declarations
 *
 * @font-face blocks must appear before :root.
 * Returns the validated CSS or throws an error.
 */
export function validateThemeCss(css: string): string {
  // Strip multi-line comments before validation
  const cleaned = css.replace(/\/\*[\s\S]*?\*\//g, '').trim();

  // Extract @font-face blocks (if any) from the CSS
  const { fontFaceBlocks, remaining } = extractFontFaceBlocks(cleaned);

  // Validate @font-face blocks (reject remote URLs, enforce size limits)
  validateFontFaceBlocks(fontFaceBlocks);

  // Now validate the remaining CSS (should be exactly :root { ... })
  const rootMatch = remaining.match(/^:root\s*\{/);
  if (!rootMatch) {
    // If there are @font-face blocks but no :root, that's an error
    // If there's nothing at all, that's also an error
    throw new Error(
      'Theme CSS must contain :root { ... } with CSS variable definitions. No other selectors or content allowed.',
    );
  }

  const rootStart = remaining.indexOf(':root');
  const openBrace = remaining.indexOf('{', rootStart);

  if (openBrace === -1) {
    throw new Error(
      'Theme CSS must contain :root { ... } with CSS variable definitions. No other selectors or content allowed.',
    );
  }

  const closeBrace = remaining.indexOf('}', openBrace + 1);

  if (closeBrace === -1) {
    throw new Error(
      'Theme CSS must contain :root { ... } with CSS variable definitions. No other selectors or content allowed.',
    );
  }

  const rootContent = remaining.substring(openBrace + 1, closeBrace).trim();

  // Validate :root content
  validateRootContent(rootContent);

  // Check nothing after :root
  const afterRoot = remaining.substring(closeBrace + 1).trim();
  if (afterRoot.length > 0) {
    throw new Error(
      'Theme CSS must contain :root { ... } with CSS variable definitions. No other selectors or content allowed.',
    );
  }

  // Return the comment-stripped CSS — this is what was actually validated,
  // so we inject exactly what we checked (defense-in-depth).
  return cleaned;
}

// ─── Font embedding (install-time) ─────────────────────────────────────────

/** Map of file extensions to font MIME types for data: URI construction. */
const FONT_EXTENSION_MIME: Record<string, string> = {
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.otf': 'font/opentype',
};

/** Convert an ArrayBuffer to a base64 string using chunked processing. */
function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunks: string[] = [];
  // Process in 8 KB chunks to avoid excessive string concatenation
  for (let i = 0; i < bytes.length; i += 8192) {
    const chunk = bytes.subarray(i, Math.min(i + 8192, bytes.length));
    chunks.push(String.fromCharCode(...chunk));
  }
  return btoa(chunks.join(''));
}

/**
 * Embed fonts referenced in @font-face blocks by fetching them from a GitHub
 * repo and converting to data: URIs.
 *
 * This runs at install time only. Relative URL references like
 * `url('./fonts/MyFont.woff2')` are resolved relative to the repo's root
 * directory and fetched from GitHub's raw content API.
 *
 * The returned CSS has all font URLs replaced with self-contained data: URIs,
 * so no network requests are needed at runtime.
 *
 * @param css - The raw theme CSS (may contain relative url() references)
 * @param repo - GitHub repo in "owner/repo" format
 * @returns CSS with all font URLs replaced by data: URIs
 */
export async function embedThemeFonts(
  css: string,
  repo: string,
  signal?: AbortSignal,
): Promise<string> {
  const baseUrl = `https://raw.githubusercontent.com/${repo}/refs/heads/main/`;

  // Collect all url() references that need fetching across all @font-face blocks
  const urlRegex = /url\(\s*(?:(['"])([^'"]*?)\1|([^'")\s]+))\s*\)/g;
  type FontRef = {
    fullMatch: string;
    quote: string;
    path: string;
    cleanPath: string;
    mime: string;
  };
  const fontRefs: FontRef[] = [];

  // Use extractFontFaceBlocks-style indexOf parsing to find @font-face blocks
  // and their url() references, without duplicating the regex approach
  let searchCss = css;
  let offset = 0;
  for (;;) {
    const atIdx = searchCss.indexOf('@font-face', 0);
    if (atIdx === -1) break;

    const openBrace = searchCss.indexOf('{', atIdx);
    if (openBrace === -1) break;

    const closeBrace = searchCss.indexOf('}', openBrace + 1);
    if (closeBrace === -1) break;

    const blockContent = searchCss.substring(openBrace + 1, closeBrace);

    // Find url() references within this block
    let urlMatch;
    urlRegex.lastIndex = 0;
    while ((urlMatch = urlRegex.exec(blockContent)) !== null) {
      const fullMatch = urlMatch[0];
      const quote = urlMatch[1] || '';
      const path = urlMatch[2] ?? urlMatch[3];

      // Skip data: URIs — already embedded
      if (path.startsWith('data:')) continue;

      if (/^https?:\/\//i.test(path)) {
        throw new Error(
          `Remote font URL "${path}" is not allowed. Only relative paths to fonts in the same GitHub repo are supported.`,
        );
      }

      const cleanPath = path.replace(/^\.\//, '');

      if (cleanPath.startsWith('/') || cleanPath.includes('..')) {
        throw new Error(
          `Font path "${path}" is not allowed. Only relative paths within the repo are supported (no "/" prefix or ".." segments).`,
        );
      }

      const ext = cleanPath.substring(cleanPath.lastIndexOf('.')).toLowerCase();
      const mime = FONT_EXTENSION_MIME[ext];
      if (!mime) {
        throw new Error(
          `Unsupported font file extension "${ext}". Supported: ${Object.keys(FONT_EXTENSION_MIME).join(', ')}.`,
        );
      }

      fontRefs.push({ fullMatch, quote, path, cleanPath, mime });
    }

    offset = closeBrace + 1;
    searchCss = searchCss.substring(offset);
  }

  if (fontRefs.length === 0) return css;

  // Fetch fonts sequentially to enforce a running total size budget
  const fetched: { ref: FontRef; dataUri: string }[] = [];
  let totalBytes = 0;
  for (const ref of fontRefs) {
    const fontUrl = baseUrl + ref.cleanPath;
    const perFontTimeout = AbortSignal.timeout(FONT_FETCH_TIMEOUT_MS);
    const fetchSignal = signal
      ? AbortSignal.any([signal, perFontTimeout])
      : perFontTimeout;
    const response = await fetch(fontUrl, { signal: fetchSignal });
    if (!response.ok) {
      throw new Error(
        `Failed to fetch font file "${ref.cleanPath}" from ${fontUrl}: ${response.status} ${response.statusText}`,
      );
    }
    const buffer = await response.arrayBuffer();
    if (buffer.byteLength > MAX_FONT_FILE_SIZE) {
      throw new Error(
        `Font file "${ref.cleanPath}" exceeds maximum size of ${MAX_FONT_FILE_SIZE / 1024 / 1024}MB.`,
      );
    }
    totalBytes += buffer.byteLength;
    if (totalBytes > MAX_TOTAL_FONT_SIZE) {
      throw new Error(
        `Total embedded font data exceeds maximum of ${MAX_TOTAL_FONT_SIZE / 1024 / 1024}MB.`,
      );
    }
    const base64 = arrayBufferToBase64(buffer);
    fetched.push({ ref, dataUri: `data:${ref.mime};base64,${base64}` });
  }

  // Replace each url() reference with its data: URI
  let result = css;
  for (const { ref, dataUri } of fetched) {
    const q = ref.quote || "'";
    result = result.replace(ref.fullMatch, `url(${q}${dataUri}${q})`);
  }

  return result;
}

/**
 * Generate a unique ID for a theme based on its repo URL or direct CSS URL.
 */
export function generateThemeId(urlOrRepo: string): string {
  // Simple hash-like ID from the URL
  let hash = 0;
  for (let i = 0; i < urlOrRepo.length; i++) {
    const char = urlOrRepo.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return `theme-${Math.abs(hash).toString(36)}`;
}

export function validateThemeCssSafely(
  css: string | undefined,
  onError?: (error: unknown) => void,
): string {
  if (!css?.trim()) return '';
  try {
    return validateThemeCss(css);
  } catch (error) {
    onError?.(error);
    return '';
  }
}

export function usesRedesignSidebarPalette(css: string): boolean {
  const declarations = css.replace(/\/\*[\s\S]*?\*\//g, '');
  return (
    /--color-sidebarRedesign[A-Za-z]*\s*:/.test(declarations) ||
    !/--color-sidebar(?!Redesign)[A-Za-z]*\s*:/.test(declarations)
  );
}

/**
 * Parse the installed theme JSON from global prefs.
 * Returns a single InstalledTheme or null if none is installed.
 */
export function parseInstalledTheme(
  json: string | undefined,
): InstalledTheme | null {
  if (!json) return null;
  try {
    const parsed = JSON.parse(json);
    if (
      parsed &&
      typeof parsed === 'object' &&
      typeof parsed.id === 'string' &&
      typeof parsed.name === 'string' &&
      typeof parsed.repo === 'string' &&
      typeof parsed.cssContent === 'string'
    ) {
      const result: InstalledTheme = {
        id: parsed.id,
        name: parsed.name,
        repo: parsed.repo,
        cssContent: parsed.cssContent,
      };
      if (
        typeof parsed.baseTheme === 'string' &&
        isBaseTheme(parsed.baseTheme)
      ) {
        result.baseTheme = parsed.baseTheme;
      }
      return result;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Serialize installed theme to JSON for global prefs.
 */
export function serializeInstalledTheme(theme: InstalledTheme | null): string {
  return JSON.stringify(theme);
}

/**
 * Extract the legacy `overrideCss` field from an installed theme JSON string.
 * Used by the one-time migration that moves the field out of InstalledTheme
 * and into the standalone `customCssOverride` global pref.
 *
 * Returns null if the JSON is missing, malformed, not an object, or does not
 * contain a non-whitespace string `overrideCss` field. Leading/trailing
 * whitespace is stripped from the returned value.
 */
export function extractLegacyOverride(json: string | undefined): string | null {
  if (!json) return null;
  try {
    const parsed = JSON.parse(json);
    if (
      parsed &&
      typeof parsed === 'object' &&
      !Array.isArray(parsed) &&
      typeof parsed.overrideCss === 'string'
    ) {
      const trimmed = parsed.overrideCss.trim();
      if (trimmed.length > 0) {
        return trimmed;
      }
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * One-time migration helper: moves a legacy `overrideCss` field out of the
 * installed theme JSON blobs and into the standalone customCssOverride value.
 *
 * Collision rule: if both light and dark carry a legacy override, light wins.
 * The other is silently dropped — users wrote one shared override in the UI
 * today; two different values is a pathological case that only shows up if
 * someone edited prefs.json by hand.
 *
 * Returns null when no migration is needed. Otherwise returns the migrated
 * override plus the re-serialized installed theme JSONs (with `overrideCss`
 * stripped). Callers write all three values back to global prefs.
 */
export function migrateLegacyOverride(params: {
  existingOverride: string | undefined;
  lightJson: string | undefined;
  darkJson: string | undefined;
}): {
  override: string;
  newLightJson: string | undefined;
  newDarkJson: string | undefined;
} | null {
  const { existingOverride, lightJson, darkJson } = params;

  if (existingOverride?.trim()) {
    return null;
  }

  const lightLegacy = extractLegacyOverride(lightJson);
  const darkLegacy = extractLegacyOverride(darkJson);
  const legacy = lightLegacy ?? darkLegacy;
  if (!legacy) {
    return null;
  }

  // parseInstalledTheme strips any unknown fields (including the legacy
  // overrideCss) by building the result from explicit field assignments.
  const stripOverride = (json: string | undefined): string | undefined => {
    const parsed = parseInstalledTheme(json);
    return parsed ? serializeInstalledTheme(parsed) : json;
  };

  return {
    override: legacy,
    newLightJson: lightLegacy ? stripOverride(lightJson) : lightJson,
    newDarkJson: darkLegacy ? stripOverride(darkJson) : darkJson,
  };
}

export type ThemeSeeds = {
  bg: string;
  surface: string;
  text: string;
  muted: string;
  accent: string;
  positive: string;
  negative: string;
  warning: string;
};

export type ThemeLayout = {
  radius: number;
  cards: 'hairline' | 'shadow' | 'flat';
  headers: 'uppercase' | 'normal';
  font: 'inter' | 'system';
};

export type SavedCustomTheme = {
  id: string;
  name: string;
  mode: 'light' | 'dark';
  cssContent: string;
  seeds: ThemeSeeds;
  layout: ThemeLayout;
};

export const SEED_KEYS = [
  'bg',
  'surface',
  'text',
  'muted',
  'accent',
  'positive',
  'negative',
  'warning',
] as const satisfies readonly (keyof ThemeSeeds)[];

export const DEFAULT_SEEDS: Record<'light' | 'dark', ThemeSeeds> = {
  dark: {
    bg: '#14161b',
    surface: '#191c22',
    text: '#e3e6ec',
    muted: '#8a90a0',
    accent: '#7cc4a4',
    positive: '#7cc4a4',
    negative: '#e48f86',
    warning: '#e0b35c',
  },
  light: {
    bg: '#f4f2ee',
    surface: '#fcfbf9',
    text: '#25262b',
    muted: '#6c6f78',
    accent: '#3a63d8',
    positive: '#25734f',
    negative: '#b5392d',
    warning: '#94600f',
  },
};

export const DEFAULT_LAYOUT: ThemeLayout = {
  radius: 6,
  cards: 'hairline',
  headers: 'uppercase',
  font: 'inter',
};

function parseHex(hex: string): [number, number, number] {
  let h = hex.replace('#', '');
  if (h.length === 3) h = [...h].map(c => c + c).join('');
  const n = parseInt(h.slice(0, 6), 16) || 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function toHex(rgb: number[]): string {
  return (
    '#' +
    rgb
      .map(v =>
        Math.max(0, Math.min(255, Math.round(v)))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}

export function mixColors(a: string, b: string, amount: number): string {
  const ca = parseHex(a);
  const cb = parseHex(b);
  return toHex(ca.map((v, i) => v + (cb[i] - v) * amount));
}

function luminance(hex: string): number {
  const [r, g, b] = parseHex(hex).map(v => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

export function accentTextFor(accent: string): string {
  return contrastRatio(accent, '#ffffff') >= contrastRatio(accent, '#000000')
    ? '#ffffff'
    : '#000000';
}

function rotateHue(hex: string, degrees: number): string {
  const [r, g, b] = parseHex(hex).map(v => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  let h = 0;
  let s = 0;
  if (d) {
    s = d / (1 - Math.abs(2 * l - 1));
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
  }
  h = (((h * 60 + degrees) % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const sector = Math.floor(h / 60);
  const [rr, gg, bb] = [
    [c, x, 0],
    [x, c, 0],
    [0, c, x],
    [0, x, c],
    [x, 0, c],
    [c, 0, x],
  ][sector];
  return toHex([(rr + m) * 255, (gg + m) * 255, (bb + m) * 255]);
}

export type Role =
  | 'bg'
  | 'surface'
  | 'text'
  | 'muted'
  | 'accent'
  | 'positive'
  | 'negative'
  | 'warning'
  | 'raised'
  | 'border'
  | 'faint'
  | 'accentText'
  | 'negativeTint'
  | 'positiveTint'
  | 'warningTint'
  | 'accentTint'
  | 'accentHover'
  | 'hover'
  | 'selected'
  | 'link'
  | 'linkLight'
  | 'shadow'
  | 'overlay'
  | 'transparent'
  | 'chart1'
  | 'chart2'
  | 'chart3'
  | 'chart4'
  | 'chart5'
  | 'chart6'
  | 'chart7'
  | 'chart8'
  | 'chart9';

export type ThemeColorKey = keyof typeof themeTokens;

export const TOKEN_ROLES: Record<ThemeColorKey, Role> = {
  pageBackground: 'bg',
  pageBackgroundModalActive: 'raised',
  pageBackgroundTopLeft: 'bg',
  pageBackgroundBottomRight: 'raised',
  pageBackgroundLineTop: 'accent',
  pageBackgroundLineMid: 'bg',
  pageBackgroundLineBottom: 'border',
  pageText: 'text',
  pageTextLight: 'muted',
  pageTextSubdued: 'muted',
  pageTextDark: 'text',
  pageTextPositive: 'positive',
  pageTextLink: 'link',
  pageTextLinkLight: 'linkLight',
  numberPositive: 'positive',
  numberNegative: 'negative',
  numberNeutral: 'muted',
  cardBackground: 'surface',
  cardBorder: 'border',
  cardShadow: 'shadow',
  tableBackground: 'surface',
  tableRowBackgroundHover: 'hover',
  tableText: 'text',
  tableTextItemAdded: 'text',
  tableTextLight: 'muted',
  tableTextSubdued: 'faint',
  tableTextSelected: 'text',
  tableTextHover: 'muted',
  tableTextInactive: 'faint',
  tableHeaderText: 'muted',
  tableHeaderBackground: 'raised',
  tableBorder: 'border',
  tableBorderSelected: 'accent',
  tableBorderHover: 'faint',
  tableBorderSeparator: 'border',
  tableRowBackgroundHighlight: 'selected',
  tableRowBackgroundHighlightText: 'text',
  tableRowBackgroundAlternate: 'surface',
  tableRowHeaderBackground: 'raised',
  tableRowHeaderText: 'muted',
  sidebarBackground: 'bg',
  sidebarItemBackgroundPending: 'warningTint',
  sidebarItemBackgroundPositive: 'positiveTint',
  sidebarItemBackgroundFailed: 'negativeTint',
  sidebarItemAccentSelected: 'accent',
  sidebarRedesignItemAccentSelected: 'accent',
  sidebarItemBackgroundHover: 'hover',
  sidebarItemText: 'text',
  sidebarItemTextUpdated: 'accent',
  sidebarItemTextSelected: 'text',
  sidebarBudgetName: 'text',
  sidebarItemBackgroundSelected: 'selected',
  sidebarHeaderText: 'muted',
  sidebarTextSubdued: 'muted',
  sidebarTextMuted: 'muted',
  sidebarTextPositive: 'positive',
  sidebarTextFailed: 'negative',
  sidebarBackgroundFailedSubtle: 'negativeTint',
  sidebarBorder: 'border',
  sidebarControlBackground: 'raised',
  sidebarBrand: 'accent',
  settingsCardBackground: 'surface',
  settingsCardBorder: 'border',
  settingsCardText: 'text',
  settingsCardTextSubdued: 'muted',
  settingsNavItemText: 'muted',
  settingsNavItemBackgroundHover: 'hover',
  settingsNavItemAccentSelected: 'accent',
  settingsNavItemTextSelected: 'text',
  settingsNavItemBackgroundSelected: 'selected',
  menuBackground: 'surface',
  menuItemBackground: 'surface',
  menuItemBackgroundHover: 'hover',
  menuItemText: 'text',
  menuItemTextHover: 'text',
  menuItemTextSelected: 'accent',
  menuItemTextHeader: 'muted',
  menuBorder: 'border',
  menuBorderHover: 'faint',
  menuKeybindingText: 'muted',
  menuAutoCompleteBackground: 'surface',
  menuAutoCompleteBackgroundHover: 'hover',
  menuAutoCompleteText: 'text',
  menuAutoCompleteTextHover: 'text',
  menuAutoCompleteTextHeader: 'muted',
  menuAutoCompleteItemTextHover: 'text',
  menuAutoCompleteItemText: 'text',
  modalBackground: 'surface',
  modalBorder: 'border',
  mobileHeaderBackground: 'surface',
  mobileHeaderText: 'text',
  mobileHeaderTextSubdued: 'muted',
  mobileHeaderTextHover: 'text',
  mobilePageBackground: 'bg',
  mobileNavBackground: 'surface',
  mobileNavItem: 'muted',
  mobileNavItemSelected: 'text',
  mobileAccountShadow: 'shadow',
  mobileAccountText: 'muted',
  mobileTransactionSelected: 'selected',
  mobileViewTheme: 'surface',
  mobileConfigServerViewTheme: 'surface',
  markdownNormal: 'accentTint',
  markdownDark: 'accent',
  markdownLight: 'accentTint',
  buttonMenuText: 'text',
  buttonMenuTextHover: 'text',
  buttonMenuBackground: 'transparent',
  buttonMenuBackgroundHover: 'hover',
  buttonMenuBorder: 'border',
  buttonMenuSelectedText: 'accentText',
  buttonMenuSelectedTextHover: 'accentText',
  buttonMenuSelectedBackground: 'accent',
  buttonMenuSelectedBackgroundHover: 'accentHover',
  buttonMenuSelectedBorder: 'accent',
  buttonPrimaryText: 'accentText',
  buttonPrimaryTextHover: 'accentText',
  buttonPrimaryBackground: 'accent',
  buttonPrimaryBackgroundHover: 'accentHover',
  buttonPrimaryBorder: 'accent',
  buttonPrimaryShadow: 'shadow',
  buttonPrimaryDisabledText: 'faint',
  buttonPrimaryDisabledBackground: 'border',
  buttonPrimaryDisabledBorder: 'border',
  buttonNormalText: 'text',
  buttonNormalTextHover: 'text',
  buttonNormalBackground: 'surface',
  buttonNormalBackgroundHover: 'hover',
  buttonNormalBorder: 'border',
  buttonNormalShadow: 'shadow',
  buttonNormalSelectedText: 'accentText',
  buttonNormalSelectedBackground: 'accent',
  buttonNormalDisabledText: 'faint',
  buttonNormalDisabledBackground: 'raised',
  buttonNormalDisabledBorder: 'border',
  buttonBareText: 'text',
  buttonBareTextHover: 'text',
  buttonBareBackground: 'transparent',
  buttonBareBackgroundHover: 'hover',
  buttonBareBackgroundActive: 'selected',
  buttonBareDisabledText: 'faint',
  buttonBareDisabledBackground: 'transparent',
  calendarText: 'text',
  calendarBackground: 'surface',
  calendarItemText: 'text',
  calendarItemBackground: 'surface',
  calendarSelectedBackground: 'selected',
  datePickerRangeBackground: 'selected',
  noticeBackground: 'positiveTint',
  noticeBackgroundLight: 'positiveTint',
  noticeBackgroundDark: 'positive',
  noticeText: 'positive',
  noticeTextLight: 'positive',
  noticeTextDark: 'positive',
  noticeTextMenu: 'positive',
  noticeTextMenuHover: 'positive',
  noticeBorder: 'positive',
  warningBackground: 'warningTint',
  warningText: 'warning',
  warningTextLight: 'warning',
  warningTextDark: 'warning',
  warningBorder: 'warning',
  errorBackground: 'negativeTint',
  errorText: 'negative',
  errorTextDark: 'negative',
  errorTextDarker: 'negative',
  errorTextMenu: 'negative',
  errorBorder: 'negative',
  upcomingBackground: 'accentTint',
  upcomingText: 'accent',
  upcomingBorder: 'accent',
  formLabelText: 'accent',
  formLabelBackground: 'accentTint',
  formInputBackground: 'surface',
  formInputBackgroundSelected: 'raised',
  formInputBackgroundSelection: 'accent',
  formInputBorder: 'border',
  formInputTextReadOnlySelection: 'text',
  formInputBorderSelected: 'accent',
  formInputText: 'text',
  formInputTextSelected: 'text',
  formInputTextPlaceholder: 'faint',
  formInputTextPlaceholderSelected: 'faint',
  formInputTextSelection: 'accentText',
  formInputShadowSelected: 'accent',
  formInputTextHighlight: 'accent',
  checkboxText: 'accentText',
  checkboxBackgroundSelected: 'accent',
  checkboxBorderSelected: 'accent',
  checkboxShadowSelected: 'accent',
  checkboxToggleBackground: 'faint',
  checkboxToggleBackgroundSelected: 'accent',
  checkboxToggleDisabled: 'border',
  pillBackground: 'raised',
  pillBackgroundLight: 'surface',
  pillText: 'text',
  pillTextHighlighted: 'text',
  pillBorder: 'border',
  pillBorderDark: 'border',
  pillBackgroundSelected: 'selected',
  pillTextSelected: 'text',
  pillBorderSelected: 'accent',
  pillTextSubdued: 'muted',
  reportsRed: 'negative',
  reportsBlue: 'link',
  reportsGreen: 'positive',
  reportsGray: 'muted',
  reportsLabel: 'text',
  reportsInnerLabel: 'text',
  reportsChartFill: 'accent',
  reportsNumberPositive: 'positive',
  reportsNumberNegative: 'negative',
  reportsNumberNeutral: 'muted',
  chartQual1: 'chart1',
  chartQual2: 'chart2',
  chartQual3: 'chart3',
  chartQual4: 'chart4',
  chartQual5: 'chart5',
  chartQual6: 'chart6',
  chartQual7: 'chart7',
  chartQual8: 'chart8',
  chartQual9: 'chart9',
  budgetNumberPositive: 'positive',
  budgetNumberNegative: 'negative',
  budgetProgressTrack: 'border',
  budgetProgressFill: 'muted',
  budgetProgressFillHigh: 'text',
  budgetProgressOver: 'negative',
  budgetNumberNegativeBackground: 'negativeTint',
  budgetNumberNeutral: 'text',
  budgetNumberZero: 'faint',
  toBudgetPositive: 'positive',
  toBudgetZero: 'faint',
  toBudgetNegative: 'negative',
  templateNumberFunded: 'positive',
  templateNumberUnderFunded: 'warning',
  noteTagBackground: 'accentTint',
  noteTagBackgroundHover: 'selected',
  noteTagDefault: 'raised',
  noteTagText: 'text',
  budgetOtherMonth: 'bg',
  budgetCurrentMonth: 'surface',
  budgetHeaderOtherMonth: 'raised',
  budgetHeaderCurrentMonth: 'raised',
  floatingActionBarBackground: 'accent',
  floatingActionBarBorder: 'accent',
  floatingActionBarText: 'accentText',
  tooltipText: 'text',
  tooltipBackground: 'surface',
  tooltipBorder: 'border',
  calendarCellBackground: 'surface',
  overlayBackground: 'overlay',
};

function buildPalette(seeds: ThemeSeeds): Record<Role, string> {
  const { bg, surface, text, accent, positive, negative, warning } = seeds;
  return {
    bg,
    surface,
    text,
    muted: seeds.muted,
    accent,
    positive,
    negative,
    warning,
    raised: mixColors(surface, text, 0.05),
    border: mixColors(surface, text, 0.1),
    faint: mixColors(surface, text, 0.35),
    accentText: accentTextFor(accent),
    negativeTint: mixColors(surface, negative, 0.14),
    positiveTint: mixColors(surface, positive, 0.14),
    warningTint: mixColors(surface, warning, 0.14),
    accentTint: mixColors(surface, accent, 0.14),
    accentHover: mixColors(accent, text, 0.15),
    hover: mixColors(surface, text, 0.08),
    selected: mixColors(surface, accent, 0.2),
    link: accent,
    linkLight: mixColors(accent, text, 0.3),
    shadow: '#000000',
    overlay: '#00000080',
    transparent: 'transparent',
    chart1: accent,
    chart2: positive,
    chart3: negative,
    chart4: warning,
    chart5: rotateHue(accent, 60),
    chart6: rotateHue(accent, 120),
    chart7: rotateHue(accent, 180),
    chart8: rotateHue(accent, 240),
    chart9: rotateHue(accent, 300),
  };
}

export const THEME_FONT_FAMILIES: Record<ThemeLayout['font'], string> = {
  inter: 'Inter Variable, Inter, sans-serif',
  system: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif',
};

export function generateThemeCss({
  seeds,
  layout,
}: {
  base: 'light' | 'dark';
  seeds: ThemeSeeds;
  layout: ThemeLayout;
}): string {
  const palette = buildPalette(seeds);
  const lines = Object.entries(TOKEN_ROLES).map(
    ([key, role]) => `  --color-${key}: ${palette[role]};`,
  );
  const radius = Math.max(0, Math.min(12, Math.round(layout.radius)));
  const upper = layout.headers === 'uppercase';
  lines.push(
    `  --radius: ${radius}px;`,
    `  --radius-sm: ${Math.round(radius / 2)}px;`,
    `  --shadow-card: ${layout.cards === 'shadow' ? '0 1px 3px #00000040' : 'none'};`,
    `  --border-card: ${layout.cards === 'flat' ? 'none' : '1px solid var(--color-tableBorder)'};`,
    `  --table-header-transform: ${upper ? 'uppercase' : 'none'};`,
    `  --table-header-size: ${upper ? '10.5px' : '12px'};`,
    `  --table-header-tracking: ${upper ? '0.07em' : '0'};`,
    `  --font-family: ${THEME_FONT_FAMILIES[layout.font]};`,
  );
  return `:root {\n${lines.join('\n')}\n}\n`;
}

export function parseSavedCustomThemes(
  json: string | undefined,
): SavedCustomTheme[] {
  if (!json) return [];
  try {
    const parsed = JSON.parse(json);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      item =>
        item &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        (item.mode === 'light' || item.mode === 'dark') &&
        typeof item.cssContent === 'string' &&
        item.seeds &&
        item.layout,
    );
  } catch {
    return [];
  }
}

export function serializeSavedCustomThemes(themes: SavedCustomTheme[]): string {
  return JSON.stringify(themes);
}
