import styles from './UserFlair.module.css';
import { DEFAULT_FLAIR_COLOR, getFlairTextColor, isValidFlairColor } from '@/lib/flairColor';

type UserFlairProps = {
  flair: string;
  color: string;
};

const UserFlair = ({ flair, color }: UserFlairProps) => {
  if (!flair) return null;

  const backgroundColor = isValidFlairColor(color) ? color : DEFAULT_FLAIR_COLOR;

  return (
    <span
      className={styles.flair}
      style={{
        backgroundColor,
        borderColor: backgroundColor,
        color: getFlairTextColor(backgroundColor),
      }}
    >
      {flair}
    </span>
  );
};

export default UserFlair;
