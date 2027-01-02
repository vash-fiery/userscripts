import { FileQuestionMark } from 'lucide-react';
import { Link } from 'react-router';

import { Button } from '@/components/ui/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';

export function NotFoundPage() {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <FileQuestionMark />
        </EmptyMedia>
        <EmptyTitle className="text-lg">
          <h1>There’s no page at this address</h1>
        </EmptyTitle>
        <EmptyDescription>
          The link may be mistyped, or the script may have been removed.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button asChild>
          <Link to="/">See all scripts</Link>
        </Button>
      </EmptyContent>
    </Empty>
  );
}
