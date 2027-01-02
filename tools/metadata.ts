// The one parser for ==UserScript== metadata blocks. The website, the version
// check, the README list and the tests all read scripts through it.

export type Metadata = [key: string, value: string][];

const BLOCK = /^\s*\/\/\s*==UserScript==([\s\S]*?)\/\/\s*==\/UserScript==/;

/** The entries of a script's metadata block, in order; empty without one. */
export function parseMetadata(source: string): Metadata {
  const entries: Metadata = [];
  for (const line of source.match(BLOCK)?.[1].split('\n') ?? []) {
    const m = line.match(/^\s*\/\/\s*@(\S+)(?:\s+(.*?))?\s*$/);
    if (m) entries.push([m[1], m[2] ?? '']);
  }
  return entries;
}

export const all = (meta: Metadata, key: string) =>
  meta.filter(([k]) => k === key).map(([, value]) => value);

export const first = (meta: Metadata, key: string): string | undefined =>
  meta.find(([k]) => k === key)?.[1];
