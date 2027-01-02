// What the website knows about a script. tools/scripts.ts fills it in.
export interface Userscript {
  slug: string;
  name: string;
  version: string;
  description: string;
  license: string;
  /** @match and @include patterns. */
  matches: string[];
  /** @exclude and @exclude-match patterns. */
  excludes: string[];
  /** @grant, without `none`. */
  grants: string[];
  requires: string[];
  lines: number;
  bytes: number;
  /** The same iPhone screen with the script off and on. */
  preview?: { off: string; on: string };
  /** The picture in link previews, if it isn't the first screenshot. */
  card?: string;
  screenshots: Screenshot[];
  /** Newest first. Empty when the build had no git history. */
  versions: Version[];
}

export interface Screenshot {
  src: string;
  caption: string;
  width: number;
  height: number;
}

export interface Version {
  version: string;
  date: string;
  changes: { hash: string; subject: string }[];
}
