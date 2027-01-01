import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSourceGraph, findCycles } from '../source-graph.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..', '..');
const config = JSON.parse(readFileSync(join(here, 'rules.json'), 'utf8'));

const matches = (id, pattern) => (pattern.endsWith('/') ? id.startsWith(pattern) : id === pattern);
const matchesAny = (id, patterns = []) => patterns.some((pattern) => matches(id, pattern));
const segmentAfter = (id, prefix) => id.slice(prefix.length).split('/')[0];

function boundaryViolations(rule, files) {
  return files
    .filter((file) => matchesAny(file.id, rule.from))
    .flatMap((file) =>
      file.imports
        .filter((target) => {
          if (rule.allow) return !matchesAny(target, rule.allow);
          return matchesAny(target, rule.deny) && !matchesAny(target, rule.except);
        })
        .map((target) => ({ rule: rule.name, from: file.id, to: target })),
    );
}

function isolationViolations(rule, files) {
  return files
    .filter((file) => file.id.startsWith(rule.isolate))
    .flatMap((file) =>
      file.imports
        .filter((target) => target.startsWith(rule.isolate))
        .filter((target) => segmentAfter(target, rule.isolate) !== segmentAfter(file.id, rule.isolate))
        .map((target) => ({ rule: rule.name, from: file.id, to: target })),
    );
}

function lengthViolations(files) {
  return files
    .filter((file) => file.lines > config.maxLines)
    .map((file) => ({ rule: 'file length', from: file.id, lines: file.lines }));
}

function cycleViolations(files) {
  return findCycles(files).map((members) => ({ rule: 'no cycles', from: members.join(' -> ') }));
}

const key = (violation) => [violation.rule, violation.from, violation.to ?? ''].join('|');

const files = buildSourceGraph(root, config.sources);
const unresolved = files.flatMap((file) => file.unresolved.map((specifier) => `${file.id} imports ${specifier}`));
const found = [
  ...config.rules.flatMap((rule) => (rule.isolate ? isolationViolations(rule, files) : boundaryViolations(rule, files))),
  ...lengthViolations(files),
  ...cycleViolations(files),
];

const known = new Map(config.knownViolations.map((entry) => [key(entry), entry]));
const problems = [...unresolved.map((line) => `unresolved import: ${line}`)];

for (const violation of found) {
  const entry = known.get(key(violation));
  if (!entry) {
    const detail = violation.to ? ` -> ${violation.to}` : violation.lines ? ` (${violation.lines} lines, limit ${config.maxLines})` : '';
    problems.push(`new violation of "${violation.rule}": ${violation.from}${detail}`);
  } else if (violation.lines && violation.lines > entry.lines) {
    problems.push(`${violation.from} grew from ${entry.lines} to ${violation.lines} lines; shrink it or split it`);
  }
}

const foundKeys = new Map(found.map((violation) => [key(violation), violation]));
for (const [entryKey, entry] of known) {
  const current = foundKeys.get(entryKey);
  if (!current) {
    problems.push(`known violation is fixed, remove it from rules.json: ${entry.rule}: ${entry.from}${entry.to ? ` -> ${entry.to}` : ''}`);
  } else if (entry.lines && current.lines < entry.lines) {
    problems.push(`${entry.from} shrank to ${current.lines} lines; lower its entry in rules.json to match`);
  }
}

if (problems.length > 0) {
  console.error(problems.join('\n'));
  console.error(`\n${problems.length} architecture problem(s). Rules and known violations: tools/architecture/rules.json`);
  process.exit(1);
}
console.log(`Architecture rules pass: ${files.length} files, ${config.rules.length} boundary rules, no cycles, ${config.knownViolations.length} known violations unchanged.`);
