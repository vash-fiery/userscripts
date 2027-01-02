import { ExternalLink } from 'lucide-react';
import type * as React from 'react';

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { REPO } from '@/lib/site';

const QUESTIONS: { title: string; answer: React.ReactNode }[] = [
  {
    title: 'How do I get ready to install one?',
    answer: (
      <>
        <p>
          Get Tampermonkey, the Safari extension that runs the scripts. Then
          turn it on in Settings, and allow it on all websites:
        </p>
        <code className="block rounded-md border well px-3 py-2 font-mono text-xs leading-5 text-foreground">
          Settings &gt; Apps &gt; Safari &gt; Extensions &gt; Tampermonkey
        </code>
        <Button variant="outline" className="w-fit" asChild>
          <a href="https://www.tampermonkey.net/?browser=safari">
            <ExternalLink />
            Get Tampermonkey
          </a>
        </Button>
      </>
    ),
  },
  {
    title: 'What does Install do?',
    answer: (
      <p>
        It opens the script in Tampermonkey, which shows it to you and asks
        before it installs.
      </p>
    ),
  },
  {
    title: 'Why do I see code when I tap Install?',
    answer: (
      <p>
        Tampermonkey is off, or not allowed on this site. Turn it on in
        Settings, then tap Install again.
      </p>
    ),
  },
  {
    title: 'How do scripts update?',
    answer: <p>Tampermonkey looks for new versions and installs them.</p>,
  },
  {
    title: 'What if something is broken?',
    answer: (
      <p>
        <a
          href={`${REPO}/issues`}
          className="text-primary underline underline-offset-4"
        >
          Report it on GitHub
        </a>{' '}
        with the address of the page.
      </p>
    ),
  },
];

/** How to get Tampermonkey working, and what to do when it doesn't. */
export function SetupCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Help</CardTitle>
      </CardHeader>
      <Accordion type="single" collapsible defaultValue={QUESTIONS[0].title}>
        {QUESTIONS.map(({ title, answer }) => (
          <AccordionItem key={title} value={title}>
            <AccordionTrigger>{title}</AccordionTrigger>
            <AccordionContent className="grid gap-3 text-pretty text-muted-foreground">
              {answer}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </Card>
  );
}
