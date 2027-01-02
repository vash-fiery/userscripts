import { Download } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { installUrl } from '@/lib/site';
import type { Userscript } from '@/lib/userscript';

/** Opens the script itself, which Tampermonkey answers with its install page. */
export function InstallButton({
  script,
  ...props
}: { script: Userscript } & React.ComponentProps<typeof Button>) {
  return (
    <Button {...props} asChild>
      <a href={installUrl(script)}>
        <Download />
        Install<span className="sr-only"> {script.name}</span>
      </a>
    </Button>
  );
}
