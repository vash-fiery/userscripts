import { Link } from 'react-router';

import { Button } from '@/components/ui/button';

export function NotFoundPage() {
  return (
    <div className="m-auto px-5 text-center">
      <h1 className="text-5xl font-semibold tracking-tighter text-balance md:text-7xl">
        Nothing runs here
      </h1>
      <p className="mt-4 text-pretty text-muted-foreground">
        This address has no page. The script may have been removed.
      </p>
      <Button size="lg" className="mt-8" asChild>
        <Link to="/">See the scripts</Link>
      </Button>
    </div>
  );
}
