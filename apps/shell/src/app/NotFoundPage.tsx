import { Button, EmptyState } from '@coffee/ui';
import { Link } from 'react-router-dom';
import {
  reloadLatest,
  updateStatus,
  useUpdate,
  type UpdateStatus,
} from './update-status';

export interface NotFoundPageProps {
  status?: UpdateStatus;
  onReload?: () => void;
}

/**
 * Also checks for a newer release on the spot. Routes live in the shell, so when
 * production serves a newer shell, a route this one does not know is probably one
 * that release added (linked from a remote that is already newer).
 */
export function NotFoundPage({
  status = updateStatus,
  onReload = () => void reloadLatest(),
}: NotFoundPageProps) {
  const newerShell = useUpdate(status) === 'shell';
  const backToShop = (
    <Link to="/" className="text-brand font-medium underline">
      Back to the shop
    </Link>
  );
  if (newerShell) {
    return (
      <EmptyState
        title="Page not found"
        description="This page is probably part of a newer version of the shop than the one open in this tab."
        action={
          <div className="flex items-center justify-center gap-4">
            <Button onClick={onReload}>Reload</Button>
            {backToShop}
          </div>
        }
      />
    );
  }
  return (
    <EmptyState
      title="Page not found"
      description="That page doesn't exist in our shop."
      action={backToShop}
    />
  );
}
