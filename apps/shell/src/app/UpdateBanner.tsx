import { Button } from '@coffee/ui';
import {
  updateStatus,
  useUpdateAvailable,
  type UpdateStatus,
} from './update-status';

const reloadPage = () => window.location.reload();

export interface UpdateBannerProps {
  status?: UpdateStatus;
  onReload?: () => void;
}

/** Offers a reload when production serves a newer release than this page runs. */
export function UpdateBanner({
  status = updateStatus,
  onReload = reloadPage,
}: UpdateBannerProps) {
  if (!useUpdateAvailable(status)) return null;
  return (
    <div
      role="status"
      className="border-b border-amber-300 bg-amber-50 text-amber-900"
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-2 text-sm">
        <span>A new version of the shop is available.</span>
        <Button variant="secondary" onClick={onReload}>
          Reload
        </Button>
      </div>
    </div>
  );
}
