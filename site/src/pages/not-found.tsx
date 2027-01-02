import { Link } from 'react-router';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export function NotFound() {
  return (
    <main className="grid min-h-svh place-items-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle as="h1">Page not found</CardTitle>
          <code className="font-mono text-xs text-muted-foreground">404</code>
        </CardHeader>
        <CardContent className="grid gap-4">
          <p className="text-muted-foreground">
            Nothing is at this address. The script may have been removed.
          </p>
          <Button className="w-fit" asChild>
            <Link to="/">See the scripts</Link>
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
