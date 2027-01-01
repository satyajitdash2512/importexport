import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, dirname, posix, sep } from 'node:path';
import { builtinModules } from 'node:module';

const SOURCE_EXTENSIONS = ['.ts', '.tsx'];
const RESOLVE_SUFFIXES = ['', '.ts', '.tsx', '/index.ts', '/index.tsx'];
const BUILTINS = new Set(builtinModules);

const STATIC_IMPORT = /^[ \t]*(?:import|export)\s[\w$*{},\s]*?\sfrom\s*['"]([^'"]+)['"]/gm;
const BARE_IMPORT = /^[ \t]*import\s*['"]([^'"]+)['"]/gm;
const DYNAMIC_IMPORT = /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g;

export const toPosix = (path) => path.split(sep).join(posix.sep);

export function countLines(text) {
  if (text.length === 0) return 0;
  const breaks = text.split('\n').length - 1;
  return text.endsWith('\n') ? breaks : breaks + 1;
}

function listSourceFiles(directory) {
  return readdirSync(directory)
    .sort()
    .flatMap((name) => {
      const path = join(directory, name);
      if (statSync(path).isDirectory()) return listSourceFiles(path);
      const isSource = SOURCE_EXTENSIONS.some((extension) => name.endsWith(extension));
      return isSource && !name.endsWith('.d.ts') ? [path] : [];
    });
}

function importSpecifiers(text) {
  const specifiers = new Set();
  for (const pattern of [STATIC_IMPORT, BARE_IMPORT, DYNAMIC_IMPORT]) {
    for (const match of text.matchAll(pattern)) specifiers.add(match[1]);
  }
  return [...specifiers];
}

function packageName(specifier) {
  const parts = specifier.split('/');
  return specifier.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0];
}

function resolveRelative(fromFile, specifier) {
  const base = join(dirname(fromFile), specifier).replace(/\.js$/, '');
  for (const suffix of RESOLVE_SUFFIXES) {
    const candidate = base + suffix;
    if (existsSync(candidate) && statSync(candidate).isFile()) return candidate;
  }
  return null;
}

export function buildSourceGraph(root, sourceRoots) {
  const paths = sourceRoots.flatMap((sourceRoot) => listSourceFiles(join(root, sourceRoot)));
  return paths.map((path) => {
    const text = readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
    const imports = new Set();
    const packages = new Set();
    const unresolved = new Set();
    for (const specifier of importSpecifiers(text)) {
      if (specifier.startsWith('.')) {
        const target = resolveRelative(path, specifier);
        if (target) imports.add(toPosix(relative(root, target)));
        else unresolved.add(specifier);
      } else if (!specifier.startsWith('node:') && !BUILTINS.has(packageName(specifier))) {
        packages.add(packageName(specifier));
      }
    }
    return {
      id: toPosix(relative(root, path)),
      lines: countLines(text),
      imports: [...imports].sort(),
      packages: [...packages].sort(),
      unresolved: [...unresolved].sort(),
    };
  });
}

export function findCycles(files) {
  const edges = new Map(files.map((file) => [file.id, file.imports]));
  const index = new Map();
  const low = new Map();
  const stack = [];
  const onStack = new Set();
  const components = [];
  let counter = 0;

  const visit = (id) => {
    index.set(id, counter);
    low.set(id, counter);
    counter += 1;
    stack.push(id);
    onStack.add(id);
    for (const next of edges.get(id) ?? []) {
      if (!index.has(next)) {
        visit(next);
        low.set(id, Math.min(low.get(id), low.get(next)));
      } else if (onStack.has(next)) {
        low.set(id, Math.min(low.get(id), index.get(next)));
      }
    }
    if (low.get(id) === index.get(id)) {
      const component = [];
      let member;
      do {
        member = stack.pop();
        onStack.delete(member);
        component.push(member);
      } while (member !== id);
      const selfLoop = (edges.get(id) ?? []).includes(id);
      if (component.length > 1 || selfLoop) components.push(component.sort());
    }
  };

  for (const id of [...edges.keys()].sort()) if (!index.has(id)) visit(id);
  return components.sort((a, b) => a[0].localeCompare(b[0]));
}
