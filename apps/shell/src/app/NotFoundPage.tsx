import { EmptyState } from '@coffee/ui';
import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <EmptyState
      title="Page not found"
      description="That page doesn't exist in our shop."
      action={
        <Link to="/" className="text-brand font-medium underline">
          Back to the shop
        </Link>
      }
    />
  );
}
