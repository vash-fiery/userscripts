import scripts from 'virtual:userscripts';

import { ChangesCard } from '@/components/changes-card';
import { Layout } from '@/components/layout';
import { ScriptCard } from '@/components/script-card';
import { SetupCard } from '@/components/setup-card';

export function Home() {
  return (
    <Layout home columns="lg:grid-cols-[1fr_24rem]">
      <div>
        {scripts.map((script) => (
          <ScriptCard key={script.slug} script={script} />
        ))}
      </div>
      <div>
        <SetupCard />
        <ChangesCard title="Recent changes" scripts={scripts} limit={8} />
      </div>
    </Layout>
  );
}
