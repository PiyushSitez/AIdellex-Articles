import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import esbuild from 'esbuild';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const outFile = path.join(rootDir, 'public', 'aidellex-react-runtime.js');

const virtualEntry = `
import * as React from 'react';
import * as ReactDOM from 'react-dom';
import { createRoot, hydrateRoot } from 'react-dom/client';
import * as jsxRuntime from 'react/jsx-runtime';
import {
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Award,
  BarChart3,
  Battery,
  BatteryCharging,
  Bookmark,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Copy,
  Cpu,
  Download,
  ExternalLink,
  Eye,
  Flame,
  Globe,
  Headphones,
  Heart,
  Info,
  Layers,
  Lock,
  Minus,
  Monitor,
  Moon,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Share2,
  Shield,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Speaker,
  Star,
  Sun,
  Tablet,
  ThumbsDown,
  ThumbsUp,
  TrendingUp,
  Watch,
  Wifi,
  X,
  Zap,
} from 'lucide-react';

const iconMap = {
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Award,
  BarChart3,
  Battery,
  BatteryCharging,
  Bookmark,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Copy,
  Cpu,
  Download,
  ExternalLink,
  Eye,
  Flame,
  Globe,
  Headphones,
  Heart,
  Info,
  Layers,
  Lock,
  Minus,
  Monitor,
  Moon,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Share2,
  Shield,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Speaker,
  Star,
  Sun,
  Tablet,
  ThumbsDown,
  ThumbsUp,
  TrendingUp,
  Watch,
  Wifi,
  X,
  Zap,
};

function FallbackIcon(props) {
  const size = props && props.size ? props.size : 18;
  const className = props && props.className ? props.className : '';
  return React.createElement(
    'svg',
    {
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 2,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      className,
      'aria-hidden': 'true',
    },
    React.createElement('circle', { cx: 12, cy: 12, r: 9 }),
    React.createElement('circle', { cx: 12, cy: 12, r: 2 })
  );
}

const lucideProxy =
  typeof Proxy !== 'undefined'
    ? new Proxy(iconMap, {
        get(target, prop) {
          if (typeof prop === 'string' && prop in target) {
            return target[prop];
          }
          if (prop === '__esModule') return true;
          if (typeof prop === 'string' && /^[A-Z]/.test(prop)) {
            return FallbackIcon;
          }
          return undefined;
        },
      })
    : iconMap;

if (typeof window !== 'undefined') {
  window.React = React;
  window.ReactDOM = Object.assign({}, ReactDOM, { createRoot, hydrateRoot });
  window.ReactDOMClient = { createRoot, hydrateRoot };
  window.__AIDELLEX_JSX_RUNTIME__ = jsxRuntime;
  window.__AIDELLEX_LUCIDE__ = lucideProxy;
}
`;

async function buildRuntime() {
  await esbuild.build({
    stdin: {
      contents: virtualEntry,
      resolveDir: rootDir,
      loader: 'js',
    },
    bundle: true,
    minify: true,
    format: 'iife',
    platform: 'browser',
    target: ['es2019'],
    define: {
      'process.env.NODE_ENV': '"production"',
    },
    outfile: outFile,
  });

  const stat = fs.statSync(outFile);
  console.log(`✓ Generated public/aidellex-react-runtime.js (${Math.round(stat.size / 1024)} KB)`);
}

buildRuntime().catch((err) => {
  console.error('Failed to generate article React runtime:', err);
  process.exit(1);
});
