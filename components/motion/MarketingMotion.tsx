import styles from "./marketing-motion.module.css";

export function HeroHeadline({
  className,
  first,
  second,
  secondClassName,
  id,
}: {
  className?: string;
  first: string;
  second: string;
  secondClassName?: string;
  id?: string;
}) {
  return (
    <h1 className={className} id={id}>
      <span className={styles.lineMask}>
        <span className={styles.line}>{first}</span>
      </span>{" "}
      <span className={styles.lineMask}>
        <span className={`${styles.line} ${secondClassName ?? ""}`}>{second}</span>
      </span>
    </h1>
  );
}

export function CTAReveal({ children }: { children: string }) {
  return (
    <span className={styles.label}>
      <span>{children}</span>
      <span aria-hidden="true" data-label={children} />
    </span>
  );
}
