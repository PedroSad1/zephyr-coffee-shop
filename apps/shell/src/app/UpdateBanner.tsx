import { Button } from '@coffee/ui';
import {
  reloadLatest,
  updateStatus,
  useUpdate,
  type UpdateStatus,
} from './update-status';

export interface UpdateBannerProps {
  status?: UpdateStatus;
  onReload?: () => void;
}

/**
 * Offers a reload when production serves a newer release than this page runs. The
 * live region is always rendered, empty until then: screen readers announce a change
 * inside an existing region, not one inserted together with its text.
 */
export function UpdateBanner({
  status = updateStatus,
  onReload = () => void reloadLatest(),
}: UpdateBannerProps) {
  const update = useUpdate(status);
  return (
    <div role="status">
      {update !== 'none' && (
        <div className="border-b border-amber-300 bg-amber-50 text-amber-900">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-2 text-sm">
            <span>A new version of the shop is available.</span>
            <Button variant="secondary" onClick={onReload}>
              Reload
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
