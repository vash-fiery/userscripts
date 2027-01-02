import { AccessCard } from '@/components/access-card';
import { PreviewCard } from '@/components/preview-card';
import { ScriptsCard } from '@/components/scripts-card';
import { SetupCard } from '@/components/setup-card';
import { SourceCard } from '@/components/source-card';
import { VersionsCard } from '@/components/versions-card';
import { WhereCard } from '@/components/where-card';
import { REPO } from '@/lib/site';
import type { Userscript } from '@/lib/userscript';

/**
 * The whole site on one page: a table of every script, and cards about the one
 * selected in it. The home page has the first script selected.
 */
export function Dashboard({
  script,
  home,
}: {
  script: Userscript;
  home: boolean;
}) {
  return (
    <main className="mx-auto grid max-w-[84rem] gap-3 pt-[max(0.75rem,env(safe-area-inset-top))] pr-[max(0.75rem,env(safe-area-inset-right))] pb-[max(1.5rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] md:gap-4 md:p-6">
      <ScriptsCard selected={script} home={home} />
      {/* Cards that remember something start over with another script. */}
      <div
        key={script.slug}
        className="grid gap-3 md:gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
      >
        <div className="grid content-start gap-3 md:gap-4">
          <PreviewCard script={script} home={home} />
          <WhereCard script={script} />
        </div>
        {/* The source takes the height that is left beside the first column. */}
        <div className="grid gap-3 md:gap-4 lg:grid-rows-[auto_minmax(0,1fr)]">
          <AccessCard script={script} />
          <SourceCard script={script} />
        </div>
      </div>
      <div className="grid items-start gap-3 md:gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <SetupCard />
        <VersionsCard key={script.slug} script={script} />
      </div>
      <footer className="px-1 pt-2 text-xs text-muted-foreground">
        Made by Vash Fiery. The repository is under{' '}
        <a
          href={`${REPO}/blob/main/LICENSE`}
          className="text-primary underline underline-offset-4"
        >
          GPL-3.0
        </a>
        , and each script names its own license.
      </footer>
    </main>
  );
}
