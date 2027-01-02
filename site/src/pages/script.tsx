import { ChangesCard } from '@/components/changes-card';
import { Layout } from '@/components/layout';
import { MetadataCard } from '@/components/metadata-card';
import { ScreenshotsCard } from '@/components/screenshots-card';
import { ScriptCard } from '@/components/script-card';
import { SourceCard } from '@/components/source-card';
import type { Userscript } from '@/lib/userscript';

export function ScriptPage({ script }: { script: Userscript }) {
  return (
    <Layout columns="lg:grid-cols-[24rem_1fr]">
      <div>
        <ScriptCard script={script} page />
        <ScreenshotsCard script={script} />
        <MetadataCard script={script} />
        <ChangesCard title="Versions" scripts={[script]} />
      </div>
      <div>
        <SourceCard script={script} />
      </div>
    </Layout>
  );
}
