import classes from './UpdateBanner.module.css';

interface UpdateBannerProps {
  onUpdate: () => void;
  onDismiss: () => void;
}

const UpdateBanner = ({ onUpdate, onDismiss }: UpdateBannerProps) => (
  <div className={classes.banner} role="status" aria-label="Update notice">
    <p className={classes.text}>New version available</p>
    <button type="button" className={classes.update} onClick={onUpdate}>
      Update
    </button>
    <button
      type="button"
      className={classes.close}
      aria-label="Dismiss update notice"
      title="Dismiss"
      onClick={onDismiss}
    >
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <path d="M6 6l12 12M18 6 6 18" />
      </svg>
    </button>
  </div>
);

export default UpdateBanner;
