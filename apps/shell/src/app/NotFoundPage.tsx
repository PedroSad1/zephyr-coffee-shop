import { Button, EmptyState } from '@coffee/ui';
import { Link } from 'react-router-dom';
import {
  updateStatus,
  useUpdateAvailable,
  type UpdateStatus,
} from './update-status';

export interface NotFoundPageProps {
  status?: UpdateStatus;
  onReload?: () => void;
}

/**
 * Also checks for a newer release on the spot: a route this shell does not know is
 * often one a newer release added, linked from a remote that is already newer.
 */
export function NotFoundPage({
  status = updateStatus,
  onReload = () => window.location.reload(),
}: NotFoundPageProps) {
  const newerRelease = useUpdateAvailable(status);
  if (newerRelease) {
    return (
      <EmptyState
        title="Page not found"
        description="This page is probably part of a newer version of the shop than the one open in this tab."
        action={<Button onClick={onReload}>Reload</Button>}
      />
    );
  }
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
