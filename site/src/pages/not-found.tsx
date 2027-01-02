import { Link } from 'react-router';

import { Layout } from '@/components/layout';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';

export function NotFound() {
  return (
    <Layout columns="max-w-sm">
      <div>
        <Card>
          <CardHeader>
            <CardTitle as="h1">Page not found</CardTitle>
            <Button asChild>
              <Link to="/">See the scripts</Link>
            </Button>
          </CardHeader>
          <p className="px-2.5 py-1.5 text-muted-foreground">
            Nothing is at this address. The script may have been removed.
          </p>
        </Card>
      </div>
    </Layout>
  );
}
