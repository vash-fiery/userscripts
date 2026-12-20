// One userscript, as the site build reads it from its metadata block.
export interface Userscript {
  slug: string;
  name: string;
  description: string;
  version: string;
  author: string;
  license: string;
  namespace: string;
  icon?: string;
  runAt?: string;
  matches: string[];
  grants: string[];
  requires: string[];
  updated?: string;
  lines: number;
  bytes: number;
  meta: [string, string][];
  screenshots: Screenshot[];
}

export interface Screenshot {
  src: string;
  caption: string;
}
