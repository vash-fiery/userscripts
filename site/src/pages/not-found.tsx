import { Link } from 'react-router';

import { Button } from '@/components/ui/button';

export function NotFoundPage() {
  return (
    <div className="m-auto panel p-8 text-center">
      <h1 className="font-semibold">Nothing runs here</h1>
      <p className="mx-auto mt-1.5 max-w-[32ch] text-sm text-pretty text-muted-foreground">
        This address has no page. The script may have been removed.
      </p>
      <Button size="lg" className="mt-5" asChild>
        <Link to="/">See the scripts</Link>
      </Button>
    </div>
  );
}
