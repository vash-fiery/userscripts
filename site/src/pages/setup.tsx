import scripts from 'virtual:userscripts';
import { ExternalLink } from 'lucide-react';
import type * as React from 'react';
import { Link } from 'react-router';

import { InstallButton } from '@/components/install-button';
import { PageHeader } from '@/components/page-header';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Item,
  ItemActions,
  ItemContent,
  ItemTitle,
} from '@/components/ui/item';
import { SETUP } from '@/lib/page';
import { pagePath, REPO } from '@/lib/site';

export function SetupPage() {
  return (
    <div className="w-full max-w-3xl">
      <PageHeader title={SETUP.title}>
        Scripts need Tampermonkey, a Safari extension, to run. This takes a few
        minutes, once.
      </PageHeader>

      <ol className="mt-6 grid gap-4">
        <Step
          number={1}
          title="Get Tampermonkey"
          description="Install Tampermonkey for Safari from the App Store."
        >
          <Button variant="outline" asChild>
            <a href="https://www.tampermonkey.net/?browser=safari">
              Get Tampermonkey
              <ExternalLink />
            </a>
          </Button>
        </Step>
        <Step
          number={2}
          title="Turn it on"
          description="In Settings, open Apps, Safari, then Extensions. Turn on Tampermonkey and allow it on all websites."
        />
        <Step
          number={3}
          title="Install a script"
          description="Tap Install. Tampermonkey shows the script and what it may do; check it and confirm."
        >
          <ul className="grid gap-2">
            {scripts.map((script) => (
              <li key={script.slug}>
                <Item variant="outline">
                  <ItemContent>
                    <ItemTitle>
                      <Link
                        to={`/${pagePath(script)}`}
                        className="underline-offset-4 hover:underline"
                      >
                        {script.name}
                      </Link>
                    </ItemTitle>
                  </ItemContent>
                  <ItemActions>
                    <InstallButton script={script} variant="secondary" />
                  </ItemActions>
                </Item>
              </li>
            ))}
          </ul>
        </Step>
      </ol>

      <h2 className="mt-10 text-lg font-semibold tracking-tight">
        If something’s not right
      </h2>
      <Accordion type="single" collapsible defaultValue="code" className="mt-2">
        <Answer id="code" question="I see code instead of an install page">
          Tampermonkey is off, or isn’t allowed on this site. Go back to step 2,
          then tap Install again.
        </Answer>
        <Answer id="nothing" question="A script does nothing on a page">
          Check that it runs there: enter the page’s address on the{' '}
          <Link to="/">list of scripts</Link>. Then reload the page, since a
          script starts when a page loads.
        </Answer>
        <Answer id="updates" question="How do I get new versions?">
          Tampermonkey looks for them and installs them by itself.
        </Answer>
        <Answer id="else" question="It’s something else">
          <a href={`${REPO}/issues`}>Report it on GitHub</a>, with the page’s
          address and what you expected to see.
        </Answer>
      </Accordion>
    </div>
  );
}

function Step({
  number,
  title,
  description,
  children,
}: {
  number: number;
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <li>
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>
              {number}. {title}
            </h2>
          </CardTitle>
          <CardDescription className="text-pretty">
            {description}
          </CardDescription>
        </CardHeader>
        {children && <CardContent>{children}</CardContent>}
      </Card>
    </li>
  );
}

function Answer({
  id,
  question,
  children,
}: {
  id: string;
  question: string;
  children: React.ReactNode;
}) {
  return (
    <AccordionItem value={id}>
      <AccordionTrigger>{question}</AccordionTrigger>
      <AccordionContent className="text-pretty text-muted-foreground">
        <p>{children}</p>
      </AccordionContent>
    </AccordionItem>
  );
}
