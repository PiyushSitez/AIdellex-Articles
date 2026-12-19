import { transform } from 'sucrase';

export type ArticleScriptLanguage = 'auto' | 'jsx' | 'js';

export interface CompiledScriptResult {
  ok: boolean;
  compiledJs: string;
  isReactOrJsx: boolean;
  candidateComponents: string[];
  manualMount: boolean;
  error?: {
    message: string;
    line?: number;
  };
}

/**
 * Escapes closing `</script` tags inside JS/JSX source when serialized inside an HTML `<script>` element.
 */
export function encodeScriptTagContent(code: string): string {
  if (!code) return '';
  return code.replace(/<\/(script)/gi, '__AIDELLEX_CLOSE_$1__');
}

/**
 * Restores escaped closing `</script` tags back to the exact original author source.
 */
export function decodeScriptTagContent(encoded: string): string {
  if (!encoded) return '';
  return encoded.replace(/__AIDELLEX_CLOSE_(script)__/gi, '</$1');
}

/**
 * Detects whether a code snippet uses React, JSX, TSX, or ES module React imports.
 */
export function isReactOrJsxCode(code: string): boolean {
  const src = (code || '').trim();
  if (!src) return false;

  if (
    /from\s+['"](?:react|react-dom(?:\/client)?|lucide-react)['"]/.test(src) ||
    /require\s*\(\s*['"](?:react|react-dom(?:\/client)?|lucide-react)['"]\s*\)/.test(src) ||
    /\bReact\.(?:createElement|Fragment|Component|useState|useEffect|useRef|useMemo|useCallback|memo|forwardRef)\b/.test(src) ||
    /\bReactDOM\.(?:createRoot|render)\b|\bcreateRoot\s*\(/.test(src) ||
    /\buse(?:State|Effect|LayoutEffect|Ref|Memo|Callback|Reducer|Context|Id)\s*\(/.test(src)
  ) {
    return true;
  }

  // JSX attribute conventions or fragment syntax
  if (
    /<[a-zA-Z][a-zA-Z0-9_.-]*\b[^>]*\bclassName\s*=\s*["'{]/.test(src) ||
    /<[a-zA-Z][a-zA-Z0-9_.-]*\b[^>]*\bhtmlFor\s*=\s*["'{]/.test(src) ||
    /\bon(?:Click|Change|Input|Submit|KeyDown|KeyUp|MouseEnter|MouseLeave)\s*=\s*\{/.test(src) ||
    /<>\s*[\s\S]*<\/>/.test(src) ||
    /return\s*(?:\(\s*)?<([A-Za-z][A-Za-z0-9_.-]*|>)/.test(src) ||
    /=>\s*\(?\s*<([A-Za-z][A-Za-z0-9_.-]*|>)/.test(src)
  ) {
    return true;
  }

  // Bare JSX fragment / component starting with '<' without HTML document wrappers
  if (
    /^<([A-Z][A-Za-z0-9_.-]*|[a-z][a-z0-9-]*)\b/.test(src) &&
    !/<!doctype|<html\b|<head\b|<body\b/i.test(src)
  ) {
    return true;
  }

  return false;
}

/**
 * Detects whether content pasted directly into the HTML textarea is actually standalone React/JSX code.
 */
export function looksLikeStandaloneReactModule(content: string): boolean {
  const src = (content || '').trim();
  if (!src) return false;
  if (/<!doctype|<html\b|<head\b|<body\b|<style\b|<script\b/i.test(src)) {
    return false;
  }

  return (
    /^\s*import\s+[\s\S]*?from\s+['"][^'"]+['"]/.test(src) ||
    /^\s*export\s+default\s+/m.test(src) ||
    (/\b(?:function|const|class)\s+[A-Z][A-Za-z0-9_]*\b/.test(src) && isReactOrJsxCode(src)) ||
    /\buse(?:State|Effect|Ref|Memo|Callback)\s*\(/.test(src)
  );
}

/**
 * Collects top-level PascalCase component identifiers in a JS/JSX module for auto-mounting
 * when an author omits `export default` or `createRoot(...)`.
 */
export function extractCandidateComponentNames(code: string): string[] {
  const candidates = new Set<string>();
  const fnRegex = /(?:^|\n)\s*(?:export\s+)?function\s+([A-Z][A-Za-z0-9_]*)\s*\(/g;
  const constRegex = /(?:^|\n)\s*(?:export\s+)?(?:const|let|var)\s+([A-Z][A-Za-z0-9_]*)\s*=\s*(?:\([^)]*\)|[A-Za-z0-9_]+)?\s*=>|(?:^|\n)\s*(?:export\s+)?(?:const|let|var)\s+([A-Z][A-Za-z0-9_]*)\s*=\s*(?:React\.)?(?:memo|forwardRef)\s*\(/g;
  const classRegex = /(?:^|\n)\s*(?:export\s+)?class\s+([A-Z][A-Za-z0-9_]*)\s+extends\b/g;

  let m: RegExpExecArray | null;
  while ((m = fnRegex.exec(code)) !== null) {
    if (m[1]) candidates.add(m[1]);
  }
  while ((m = constRegex.exec(code)) !== null) {
    if (m[1]) candidates.add(m[1]);
    if (m[2]) candidates.add(m[2]);
  }
  while ((m = classRegex.exec(code)) !== null) {
    if (m[1]) candidates.add(m[1]);
  }

  // Prefer conventional entry names first
  const priority = ['App', 'Article', 'ArticleContent', 'Main', 'Page', 'Component'];
  const ordered: string[] = [];
  for (const name of priority) {
    if (candidates.has(name)) {
      ordered.push(name);
      candidates.delete(name);
    }
  }
  for (const name of candidates) {
    ordered.push(name);
  }
  return ordered;
}

/**
 * Compiles JavaScript, JSX, TypeScript/TSX, and ES module imports/exports into
 * clean ES2019 CommonJS-wrapped browser JavaScript using Sucrase.
 */
export function compileArticleScriptBlock(
  rawCode: string,
  explicitLang: ArticleScriptLanguage = 'auto'
): CompiledScriptResult {
  const trimmed = (rawCode || '').trim();
  if (!trimmed) {
    return {
      ok: true,
      compiledJs: '',
      isReactOrJsx: false,
      candidateComponents: [],
      manualMount: false,
    };
  }

  const detectedReact = explicitLang === 'jsx' ? true : isReactOrJsxCode(trimmed);
  const manualMount = /\b(?:ReactDOM\s*\.\s*(?:render|createRoot)|createRoot)\s*\(/.test(trimmed);

  // If the author pasted a bare JSX snippet (e.g. `<section ...><button onClick={...}>...</button></section>`),
  // wrap it inside an auto-exported functional component so it compiles and renders seamlessly.
  let sourceToTransform = trimmed;
  if (
    detectedReact &&
    /^</.test(trimmed) &&
    !/\b(?:function|class|const|let|var|import|export)\b/.test(trimmed.slice(0, 80))
  ) {
    sourceToTransform = `export default function __AidellexInlineJsx() {\n  return (\n    <>\n${trimmed}\n    </>\n  );\n}`;
  }

  const candidateComponents = extractCandidateComponentNames(sourceToTransform);

  try {
    const transformed = transform(sourceToTransform, {
      transforms: ['jsx', 'typescript', 'imports'],
      jsxRuntime: 'classic',
      jsxPragma: 'React.createElement',
      jsxFragmentPragma: 'React.Fragment',
    });

    // Escape literal `</script` sequences inside string/template literals before embedding into HTML
    const safeJs = (transformed.code || '').replace(/<\/script/gi, '<\\/script');

    return {
      ok: true,
      compiledJs: safeJs,
      isReactOrJsx: detectedReact,
      candidateComponents,
      manualMount,
    };
  } catch (err: any) {
    const lineMatch = typeof err?.message === 'string' ? err.message.match(/\((\d+):\d+\)/) : null;
    const parsedLine = lineMatch ? parseInt(lineMatch[1], 10) : err?.loc?.line;
    return {
      ok: false,
      compiledJs: '',
      isReactOrJsx: detectedReact,
      candidateComponents,
      manualMount,
      error: {
        message: err?.message || 'Syntax error while compiling JavaScript / JSX code.',
        line: Number.isFinite(parsedLine) ? parsedLine : undefined,
      },
    };
  }
}
