import { Button } from '@/components/ui/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '@/components/ui/empty';
import { href } from '@/lib/site';

export function NotFoundPage() {
  return (
    <Empty className="mt-16">
      <EmptyHeader>
        <EmptyTitle
          role="heading"
          aria-level={1}
          className="text-3xl font-extrabold"
        >
          There’s no page at this address
        </EmptyTitle>
        <EmptyDescription>
          The link may be mistyped, or the script may have been removed.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button size="lg" asChild>
          <a href={href()}>See all scripts</a>
        </Button>
      </EmptyContent>
    </Empty>
  );
}
