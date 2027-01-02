import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

/** What has to work before the first script does. */
export function SetupCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Set up Tampermonkey first</CardTitle>
        <Button asChild>
          <a href="https://www.tampermonkey.net/?browser=safari">Get it</a>
        </Button>
      </CardHeader>
      <p className="px-2.5 py-1.5">
        Turn it on in Settings and allow it on all websites:
      </p>
      <p className="overflow-x-auto border-y well px-2.5 py-1 font-mono text-xs whitespace-nowrap">
        {['Apps', 'Safari', 'Extensions', 'Tampermonkey'].map((row, i) => (
          <span key={row}>
            {i > 0 && <span className="text-primary"> › </span>}
            {row}
          </span>
        ))}
      </p>
      <p className="px-2.5 py-1.5 text-muted-foreground">
        Then tap Install. If you see code instead, Tampermonkey is still off.
      </p>
    </Card>
  );
}
