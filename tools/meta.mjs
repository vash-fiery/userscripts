// Reading the ==UserScript== metadata block, shared by the script build and
// the site build.

export const META_RE =
  /^\s*(\/\/\s*==UserScript==[\s\S]*?\/\/\s*==\/UserScript==)/;

// Returns the block's entries as [key, value] pairs, in order. Keys repeat
// (@match, @grant, ...), so this is a list, not an object.
export function parseMeta(block) {
  const entries = [];
  for (const line of block.split('\n')) {
    const m = line.match(/^\s*\/\/\s*@(\S+)(?:\s+(.*?))?\s*$/);
    if (m) entries.push([m[1], m[2] ?? '']);
  }
  return entries;
}
