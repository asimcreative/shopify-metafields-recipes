// Checks Markdown docs: code samples and links.

import { access } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { checkOutputs, checkTags } from './liquid.mjs';

/** Returns fenced code blocks as { lang, code, line }. */
export function codeBlocks(source) {
  const blocks = [];
  const lines = source.split('\n');
  let open = null;
  lines.forEach((line, i) => {
    const fence = line.match(/^\s*(```+|~~~+)\s*([\w-]*)/);
    if (!fence) {
      if (open) open.body.push(line);
      return;
    }
    if (!open) {
      open = { marker: fence[1], lang: fence[2].toLowerCase(), line: i + 1, body: [] };
    } else if (line.trim().startsWith(open.marker)) {
      blocks.push({ lang: open.lang, code: open.body.join('\n'), line: open.line });
      open = null;
    } else {
      open.body.push(line);
    }
  });
  if (open) blocks.push({ lang: open.lang, code: open.body.join('\n'), line: open.line, unclosed: true });
  return blocks;
}

/** GitHub-style heading anchor. */
export function slugify(heading) {
  return heading
    .trim()
    .toLowerCase()
    .replace(/`/g, '')
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .replace(/\s/g, '-');
}

/** Collects the anchors of every heading (duplicates get -1, -2, ...). */
export function anchors(source) {
  const seen = new Map();
  const result = new Set();
  const withoutCode = source.replace(/^(```|~~~)[\s\S]*?^\1/gm, '');
  for (const match of withoutCode.matchAll(/^#{1,6}\s+(.+?)\s*#*\s*$/gm)) {
    const base = slugify(match[1].replace(/\[([^\]]*)\]\([^)]*\)/g, '$1'));
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    result.add(count ? `${base}-${count}` : base);
  }
  return result;
}

/** Returns [{ target, line }] for inline Markdown links outside code. */
export function links(source) {
  const found = [];
  const lines = source.split('\n');
  let inCode = false;
  lines.forEach((line, i) => {
    if (/^\s*(```|~~~)/.test(line)) {
      inCode = !inCode;
      return;
    }
    if (inCode) return;
    const clean = line.replace(/`[^`]*`/g, '');
    for (const match of clean.matchAll(/\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
      found.push({ target: match[1], line: i + 1 });
    }
  });
  return found;
}

async function exists(path) {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

/**
 * Validates one Markdown file. Liquid samples must have balanced tags, JSON
 * samples must parse, and relative links and #anchors must resolve.
 */
export async function checkMarkdown(source, file, root) {
  const errors = [];
  const blocks = codeBlocks(source);
  for (const block of blocks) {
    if (block.unclosed) errors.push(`line ${block.line}: code fence is never closed`);
    if (block.lang === 'liquid') {
      for (const error of [...checkTags(block.code), ...checkOutputs(block.code)]) {
        errors.push(`liquid sample at line ${block.line}: ${error}`);
      }
    }
    if (block.lang === 'json') {
      try {
        JSON.parse(block.code);
      } catch (error) {
        errors.push(`json sample at line ${block.line}: ${error.message}`);
      }
    }
  }
  const ownAnchors = anchors(source);
  for (const { target, line } of links(source)) {
    if (/^(https?:|mailto:|tel:)/.test(target)) continue;
    const [path, hash] = target.split('#');
    if (!path) {
      if (!ownAnchors.has(hash)) errors.push(`line ${line}: anchor #${hash} does not match a heading`);
      continue;
    }
    const resolved = resolve(dirname(file), decodeURIComponent(path));
    if (!resolved.startsWith(resolve(root))) {
      errors.push(`line ${line}: link ${target} points outside the repository`);
    } else if (!(await exists(resolved))) {
      errors.push(`line ${line}: link ${target} points at a missing file`);
    }
  }
  return { errors, blocks: blocks.length };
}
