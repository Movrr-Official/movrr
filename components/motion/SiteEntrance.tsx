import { BrandMark } from "@/components/brand/BrandMark";
import styles from "./site-entrance.module.css";

export function SiteEntrance() {
  return (
    <div className={styles.entrance} data-site-entrance aria-hidden="true">
      <BrandMark size={176} className={styles.mark} priority />
    </div>
  );
}
