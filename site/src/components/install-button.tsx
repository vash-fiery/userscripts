import { Download } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { installUrl } from '@/lib/site';
import type { Userscript } from '@/lib/userscript';

export function InstallButton({ script }: { script: Userscript }) {
  return (
    <Button size="lg" asChild>
      <a href={installUrl(script)}>
        <Download />
        Install<span className="sr-only"> {script.name}</span>
      </a>
    </Button>
  );
}
