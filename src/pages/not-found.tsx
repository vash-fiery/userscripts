import { Button } from '@/components/ui/button';
import { Link } from '@/lib/router';

export function NotFoundPage() {
  return (
    <div className="flex flex-col items-center py-32 text-center">
      <p className="font-mono text-sm text-primary">404</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">
        Page not found
      </h1>
      <p className="mt-2 text-muted-foreground">
        There’s no script or page at this address.
      </p>
      <Button className="mt-8" asChild>
        <Link href="/">Back to all scripts</Link>
      </Button>
    </div>
  );
}
