"use client";

import { useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowLeft, ArrowRight, Plus, Search, X } from "lucide-react";
import { StoreBadges } from "@/components/app-showcase/StoreBadges";
import coin from "@/public/images/movrr-coin.png";
import { CTAReveal } from "@/components/motion/MarketingMotion";
import { appShowcaseCopy } from "@/lib/app-showcase/copy";
import type { Locale } from "@/lib/i18n/config";
import type { Reward } from "@/lib/marketplace/catalogue";
import { copy } from "@/lib/marketplace/copy";
import styles from "./marketplace.module.css";

type ItemProps = { item: Reward; locale: Locale };

function Photo({ item, large = false }: { item: Reward; large?: boolean }) {
  const [failed, setFailed] = useState(false);
  return item.image && !failed ? (
    <Image
      src={item.image}
      alt=""
      fill
      sizes={
        large
          ? "(min-width:768px) 50vw, 100vw"
          : "(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw"
      }
      onError={() => setFailed(true)}
      className={styles.photo}
    />
  ) : (
    <span className="absolute inset-0 grid place-items-center bg-movrr-bg-primary px-6 text-center text-3xl font-semibold tracking-tight text-movrr-text-inverse">
      {item.partner || "MOVRR"}
    </span>
  );
}

function Coin({ size = 24 }: { size?: number }) {
  // Keep the app's lossless PNG at every pixel density, including 3x displays.
  return (
    <Image
      unoptimized
      src={coin}
      alt=""
      width={size}
      height={size}
      className="shrink-0"
    />
  );
}

function Points({
  amount,
  locale,
  size,
}: {
  amount: number;
  locale: Locale;
  size?: number;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 font-semibold tabular-nums">
      <Coin size={size} />
      {amount.toLocaleString(locale === "nl" ? "nl-NL" : "en-GB")}{" "}
      {copy[locale].points}
    </span>
  );
}

function Estimate({ item, locale }: ItemProps) {
  const t = copy[locale];
  const [earned, setEarned] = useState("");
  const [balance, setBalance] = useState("");
  const valid =
    /^\d+$/.test(earned) && Number(earned) > 0 && /^\d*$/.test(balance);
  const remaining = Math.max(0, item.points - Number(balance));
  const rides = valid ? Math.ceil(remaining / Number(earned)) : null;
  const field =
    "block h-11 w-full rounded-lg border border-movrr-text-brand/25 bg-movrr-bg-canvas pl-9 pr-2 text-base tabular-nums";
  return (
    <details className="my-6 border-y border-movrr-border-soft py-1">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between font-semibold">
        {t.calculator}
        <Plus size={18} aria-hidden />
      </summary>
      <div className="grid grid-cols-2 items-end gap-3 text-sm">
        <label>
          {t.input}
          <span className={styles.amount}>
            <Coin size={20} />
            <input
              className={field}
              inputMode="numeric"
              maxLength={8}
              value={earned}
              onChange={(e) => setEarned(e.target.value)}
            />
          </span>
        </label>
        <label>
          {t.balance}
          <span className={styles.amount}>
            <Coin size={20} />
            <input
              className={field}
              inputMode="numeric"
              maxLength={8}
              placeholder="0"
              value={balance}
              onChange={(e) => setBalance(e.target.value)}
            />
          </span>
        </label>
      </div>
      <output className="mt-4 block font-semibold" aria-live="polite">
        {!earned ? (
          ""
        ) : rides === null ? (
          t.invalid
        ) : rides === 0 ? (
          t.covered
        ) : (
          <>
            {rides.toLocaleString(locale)} {rides === 1 ? t.ride : t.rides}
            <span className="mt-1 flex flex-wrap items-center gap-x-1 text-sm font-normal">
              <Points amount={remaining} locale={locale} size={20} />{" "}
              {t.remaining}
            </span>
          </>
        )}
      </output>
      <p className="mt-2 mb-4 text-sm leading-relaxed text-movrr-text-brand/85">
        {t.hint}
      </p>
    </details>
  );
}

function RewardDialog({
  item,
  locale,
  children,
}: ItemProps & { children: ReactNode }) {
  const t = copy[locale];
  const labels: Record<string, string> = t.categories;
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>{children}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-80 bg-movrr-bg-backdrop/55 backdrop-blur-xs motion-safe:data-[state=open]:animate-in motion-safe:data-[state=open]:fade-in-0 motion-safe:data-[state=closed]:animate-out motion-safe:data-[state=closed]:fade-out-0" />
        <Dialog.Content
          className={styles.dialog}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            (event.target as HTMLElement)
              .querySelector<HTMLElement>("h2")
              ?.focus({ preventScroll: true });
          }}
        >
          <div className={styles.detailPhoto}>
            <Photo item={item} large />
          </div>
          <div className={styles.detailCopy}>
            <p className={styles.eyebrow}>
              {[item.partner, labels[item.category] || item.category]
                .filter(Boolean)
                .join(" · ")}
            </p>
            <Dialog.Title
              tabIndex={-1}
              className="mt-4 mb-5 text-3xl leading-none font-semibold tracking-[-0.05em] outline-none lg:text-5xl"
            >
              {item.title}
            </Dialog.Title>
            <Points amount={item.points} locale={locale} size={28} />
            <Dialog.Description className="mt-4 leading-relaxed text-movrr-text-brand/85">
              {item.comingSoon ? t.previewNote : item.description || t.check}
            </Dialog.Description>
            {item.points > 0 && <Estimate item={item} locale={locale} />}
            <p className="mt-5 font-semibold">
              {item.comingSoon
                ? t.soon
                : item.available
                  ? t.redeem
                  : t.unavailable}
            </p>
            <p className="mt-2 mb-6 text-sm leading-relaxed text-movrr-text-brand/85">
              {item.comingSoon
                ? t.previewDetail
                : item.available
                  ? t.details
                  : t.paused}
            </p>
            <StoreBadges copy={appShowcaseCopy[locale].download} />
          </div>
          <Dialog.Close
            aria-label={t.close}
            className="absolute top-3 right-3 grid size-11 place-items-center rounded-full bg-movrr-bg-canvas hover:bg-movrr-bg-soft"
          >
            <X size={20} />
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function Spotlight({
  items,
  locale,
}: {
  items: Reward[];
  locale: Locale;
}) {
  const t = copy[locale];
  const [{ index, previous }, setSlide] = useState({ index: 0, previous: -1 });
  const picks = (["coffee", "lunch", "smoothie", "museum", "cinema"] as const)
    .map((key) => items.find((reward) => reward.story === key))
    .filter((reward): reward is Reward => !!reward);
  if (!picks.length) picks.push(items[0]);
  const active = index % picks.length;
  const item = picks[active];
  const start = useRef<{ x: number; y: number } | null>(null);
  const move = (step: number) => {
    setSlide((current) => ({
      previous: current.index,
      index: (current.index + step + picks.length) % picks.length,
    }));
  };
  return (
    <section className="bg-movrr-bg-soft" aria-label={t.feature}>
      <div className={`movrr-shell ${styles.spread}`}>
        <div
          className={styles.featurePhoto}
          onPointerDown={(event) => {
            if (!event.isPrimary || event.pointerType === "mouse") return;
            event.currentTarget.setPointerCapture(event.pointerId);
            start.current = { x: event.clientX, y: event.clientY };
          }}
          onPointerCancel={() => {
            start.current = null;
          }}
          onPointerUp={(event) => {
            if (!start.current || !event.isPrimary) return;
            const dx = event.clientX - start.current.x;
            const dy = event.clientY - start.current.y;
            start.current = null;
            if (Math.abs(dx) > Math.max(44, Math.abs(dy) * 1.5))
              move(dx < 0 ? 1 : -1);
          }}
        >
          {picks.map((pick, i) => (
            <div
              key={pick.id}
              aria-hidden="true"
              data-active={active === i}
              data-previous={previous === i}
            >
              <Photo item={pick} large />
            </div>
          ))}
        </div>
        <div className={styles.featureCopy}>
          <div className={styles.chapter}>
            <p className={styles.eyebrow}>{item.story ? t.feature : t.name}</p>
            {picks.length > 1 && (
              <>
                <span className={styles.track} aria-hidden>
                  <span
                    style={{
                      transform: `scaleX(${(active + 1) / picks.length})`,
                    }}
                  />
                </span>
                <span className="text-xs font-medium tabular-nums">
                  {String(active + 1).padStart(2, "0")} /{" "}
                  {String(picks.length).padStart(2, "0")}
                </span>
              </>
            )}
          </div>
          {/* Stack the stories so the controls stay still even when translated copy wraps. */}
          <div className={styles.stories} aria-live="polite" aria-atomic="true">
            {picks.map((pick, i) => {
              const [headline, story] = t.stories[pick.story ?? "other"];
              return (
                <div key={pick.id} aria-hidden={i !== active}>
                  <h2 className="my-5 max-w-[15ch] text-[clamp(2.2rem,4vw,4rem)] leading-[1.01] font-semibold tracking-[-0.05em] text-balance">
                    {headline}
                  </h2>
                  <p className="max-w-sm leading-relaxed text-pretty text-movrr-text-brand/85">
                    {story}
                  </p>
                </div>
              );
            })}
          </div>
          <div key={item.id} className={styles.offer}>
            <div>
              <p className="text-lg font-semibold tracking-tight">
                {item.title}
              </p>
              {item.partner && (
                <p className="text-sm text-movrr-text-brand/85">
                  {item.partner}
                </p>
              )}
            </div>
            <div className="text-sm">
              <Points amount={item.points} locale={locale} />
              {!item.available && (
                <p className={styles.status}>
                  {item.comingSoon ? t.soon : t.unavailable}
                </p>
              )}
            </div>
          </div>
          <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
            <RewardDialog item={item} locale={locale}>
              <button className="group inline-flex min-h-11 items-center gap-3 text-sm font-semibold">
                <CTAReveal>{t.viewReward}</CTAReveal>
                <ArrowRight
                  size={17}
                  className="motion-safe:transition-transform group-hover:translate-x-1"
                />
              </button>
            </RewardDialog>
            {picks.length > 1 && (
              <div
                className={styles.controls}
                onKeyDown={(event) => {
                  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight")
                    return;
                  event.preventDefault();
                  move(event.key === "ArrowRight" ? 1 : -1);
                }}
              >
                <button aria-label={t.previous} onClick={() => move(-1)}>
                  <ArrowLeft size={17} />
                </button>
                <button aria-label={t.next} onClick={() => move(1)}>
                  <ArrowRight size={17} />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function Card({ item, locale, wide }: ItemProps & { wide: boolean }) {
  const labels: Record<string, string> = copy[locale].categories;
  return (
    <RewardDialog item={item} locale={locale}>
      <button className={styles.card}>
        <span className={styles.frame}>
          <Photo item={item} large={wide} />
          <span className={styles.plus}>
            <Plus aria-hidden size={21} strokeWidth={1.5} />
          </span>
        </span>
        <span className={styles.eyebrow}>
          {item.partner || labels[item.category] || item.category}
        </span>
        <span className={styles.cardTitle}>{item.title}</span>
        <span className={styles.cardPrice}>
          <Points amount={item.points} locale={locale} />
          {!item.available && (
            <span className={styles.status}>
              {item.comingSoon ? copy[locale].soon : copy[locale].unavailable}
            </span>
          )}
        </span>
      </button>
    </RewardDialog>
  );
}

const normalize = (value: string) =>
  value.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");

export function Catalogue({
  items,
  locale,
  compact,
}: {
  items: Reward[];
  locale: Locale;
  compact: boolean;
}) {
  const t = copy[locale];
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const labels: Record<string, string> = t.categories;
  const categories = new Set(items.map((item) => item.category));
  const order = [...new Set([...Object.keys(labels), ...categories])].filter(
    (key) => categories.has(key),
  );
  const term = normalize(query.trim());
  const matches = items.filter(
    (item) =>
      (!category || category === item.category) &&
      normalize(
        [item.title, item.partner, labels[item.category] || item.category].join(
          " ",
        ),
      ).includes(term),
  );
  // A full collection alternates rows of three and two. Keep search results uniform.
  const groupedCount =
    compact || term || category ? 0 : Math.floor(matches.length / 5) * 5;
  return (
    <>
      {!compact && (
        <div className="mt-8 flex flex-wrap items-center justify-between gap-5">
          <div className="flex max-w-full gap-2 overflow-x-auto py-1">
            {["", ...order].map((key) => (
              <button
                key={key}
                type="button"
                aria-pressed={category === key}
                onClick={() => setCategory(key)}
                className="min-h-11 shrink-0 rounded-full border border-movrr-border-soft px-5 text-sm font-medium transition-colors hover:bg-movrr-bg-soft focus-visible:-outline-offset-4 aria-pressed:bg-movrr-bg-primary aria-pressed:text-movrr-text-inverse"
              >
                {key ? (labels[key] ?? key) : t.all}
              </button>
            ))}
          </div>
          <label className="flex min-h-11 w-full items-center gap-3 border-b border-movrr-text-brand/40 focus-within:border-movrr-text-brand sm:w-72">
            <Search aria-hidden size={18} />
            <input
              type="search"
              aria-label={t.search}
              placeholder={t.search}
              className="w-full text-base outline-none placeholder:text-movrr-text-brand/80"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
        </div>
      )}
      <ul className={styles.grid}>
        {matches.map((item, index) => {
          const wide = index < groupedCount && index % 5 >= 3;
          return (
            <li key={item.id} data-wide={wide}>
              <Card item={item} locale={locale} wide={wide} />
            </li>
          );
        })}
      </ul>
      {!matches.length && (
        <div role="status" className="py-12 text-center">
          <p>{t.empty}</p>
          <button
            className="mt-3 min-h-11 underline"
            onClick={() => {
              setQuery("");
              setCategory("");
            }}
          >
            {t.clear}
          </button>
        </div>
      )}
    </>
  );
}
