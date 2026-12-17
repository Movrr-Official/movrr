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
              src="/images/app/community-ride-together.webp"
              width={900}
              height={680}
              alt=""
              sizes="(min-width:1024px) 520px, 100vw"
              className="mt-7 h-36 w-full rounded-3xl object-cover object-[center_18%] md:h-56 lg:mt-10 lg:h-auto"
            />
          </div>
          <FeedbackForm locale={locale} />
        </div>
      </main>
      <Footer cta={false} />
    </>
  );
}
