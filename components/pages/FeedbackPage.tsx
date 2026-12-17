import Image from "next/image";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import type { Locale } from "@/lib/i18n/config";
import { FeedbackForm } from "@/components/FeedbackForm";

import { getDictionary } from "@/lib/i18n/dictionary";

export async function FeedbackPage({ locale }: { locale: Locale }) {
  const copy = (await getDictionary(locale)).pages.feedback;
  return (
    <>
      <Navbar variant="light" />
      <main
        id="main-content"
        className="bg-movrr-bg-canvas text-movrr-text-brand"
      >
        <div className="mx-auto grid max-w-7xl items-start gap-8 px-6 pb-20 pt-28 md:pt-36 lg:grid-cols-[1fr_1.04fr] lg:gap-20 lg:px-12 lg:pb-32">
          <div>
            <h1 className="text-balance text-[clamp(2.75rem,5.6vw,5rem)] font-semibold leading-[1.02] tracking-[-0.055em]">
              {copy.title}
            </h1>
            <p className="mt-5 max-w-md text-lg leading-relaxed text-movrr-text-brand/85">
              {copy.intro}
            </p>
            <Image
              src="/images/movrr-rider-feedback.webp"
              width={1536}
              height={1024}
              alt=""
              sizes="(min-width:1280px) 542px, (min-width:1024px) 45vw, calc(100vw - 48px)"
              className="mt-7 aspect-[3/2] h-auto w-full rounded-3xl object-cover sm:aspect-[2/1] sm:object-[center_35%] lg:mt-10 lg:aspect-[3/2]"
            />
          </div>
          <FeedbackForm locale={locale} />
        </div>
      </main>
      <Footer cta={false} />
    </>
  );
}
