import scripts from 'virtual:userscripts';

import { matchAddress, parseAddress, sites } from '@/lib/match';
import type { Userscript } from '@/lib/userscript';

export interface Found {
  /** What was typed is an address, and this is its site. */
  place?: string;
  shown: { script: Userscript; pattern?: string }[];
  rest: Userscript[];
}

/** An address finds the scripts that run there. Other text searches them. */
export function find(text: string): Found {
  const url = parseAddress(text);
  const words = text.trim().toLowerCase();
  const shown: Found['shown'] = [];
  const rest: Userscript[] = [];
  for (const script of scripts) {
    const pattern = url && matchAddress(script, url);
    const about = [script.name, script.description, ...sites(script)];
    if (url ? pattern : about.join(' ').toLowerCase().includes(words)) {
      shown.push({ script, pattern });
    } else {
      rest.push(script);
    }
  }
  return {
    place: url && (new URL(url).hostname || 'that file'),
    shown,
    rest,
  };
}

/** "2 scripts run", "No scripts run". */
export const countRunning = (n: number) =>
  n === 0 ? 'No scripts run' : n === 1 ? '1 script runs' : `${n} scripts run`;
