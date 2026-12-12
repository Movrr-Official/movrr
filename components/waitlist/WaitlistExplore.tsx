"use client";

import Image from "next/image";
import { CTAReveal } from "@/components/motion/MarketingMotion";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useState } from "react";
import type { Locale } from "@/lib/i18n/config";
import type { ReactNode } from "react";
import { withLocalePath } from "@/lib/i18n/routing";

const cityImages = ["rotterdam", "the-hague", "amsterdam", "utrecht"];
const hardwareImages = [
  "wheel-disc",
  "frame-panel",
  "rear-panel",
  "cargo-side-panel",
];

export function WaitlistExplore({
  locale,
  cities,
  children,
}: {
  locale: Locale;
  cities: string[];
  children: ReactNode;
}) {
  const nl = locale === "nl";
  const [activeHardware, setActiveHardware] = useState(0);
  const labels = nl
    ? {
        hardwareTitle: "Zichtbaar onderweg.",
        hardwareBody:
          "MOVRR verkent verschillende manieren om campagnes zichtbaar te maken op de fiets. De uitrusting en deelname kunnen per campagne verschillen.",
        hardwareNames: [
          "Wielpaneel",
          "Framepaneel",
          "Bagagedragerpaneel",
          "Bakfietspaneel",
        ],
        hardwareNote:
          "Afbeeldingen ter illustratie; uitvoering en beschikbaarheid kunnen verschillen.",
        previous: "Vorige afbeelding",
        nextImage: "Volgende afbeelding",
        cityTitle: "Stad voor stad.",
        cityBody:
          "Kies de stad waar je fietst of met MOVRR wilt samenwerken. We vullen die alvast voor je in.",
        cityCta: "Kies deze stad",
        faq: "Vragen? Wij geven antwoord.",
        questions: [
          [
            "Wat gebeurt er na mijn aanmelding?",
            "We bevestigen je aanmelding per e-mail en houden je op de hoogte van nieuws en mogelijkheden in jouw stad.",
          ],
          [
            "Hoe zie ik wat er in mijn stad beschikbaar is?",
            "Kijk in de app welke campagnes, groepsritten en beloningen voor jou beschikbaar zijn. Met stadsupdates hoor je ook wat er aankomt.",
          ],
          [
            "Zit ik ergens aan vast?",
            "Nee. Je kunt je op elk moment afmelden voor de updates.",
          ],
          [
            "Kan ik me aanmelden als merk of partner?",
            "Ja. Kies bovenaan het formulier voor Merk of Partner.",
          ],
          [
            "Staat mijn stad er niet tussen?",
            "Je kunt je eigen stad invullen in het aanmeldformulier.",
          ],
          [
            "Wat gebeurt er met mijn gegevens?",
            "We gebruiken je gegevens om je aanmelding te verwerken en je op de hoogte te houden van MOVRR. In ons privacybeleid lees je meer over hoe we met je gegevens omgaan.",
          ],
        ],
        help: "Bekijk het helpcentrum",
      }
    : {
        hardwareTitle: "Made to be seen.",
        hardwareBody:
          "MOVRR explores different ways to make campaigns visible on bikes. Equipment and participation may vary by campaign.",
        hardwareNames: [
          "Wheel panel",
          "Frame panel",
          "Rear rack panel",
          "Cargo side panel",
        ],
        hardwareNote:
          "Images are illustrative; designs and availability may vary.",
        previous: "Previous image",
        nextImage: "Next image",
        cityTitle: "City by city.",
        cityBody:
          "Choose the city where you ride or want to work with MOVRR. We’ll fill it in for you.",
        cityCta: "Choose this city",
        faq: "Questions? Answered.",
        questions: [
          [
            "What happens after I join?",
            "We’ll confirm your registration by email and keep you posted about news and opportunities in your city.",
          ],
          [
            "How do I see what’s available in my city?",
            "Check the app for campaigns, community rides and rewards available to you. City updates let you know what’s coming.",
          ],
          [
            "Am I committing to anything?",
            "No. You can unsubscribe from updates at any time.",
          ],
          [
            "Can I register as a brand or partner?",
            "Yes. Select Brand or Partner at the top of the form.",
          ],
          [
            "What if my city isn’t listed?",
            "You can enter your own city in the registration form.",
          ],
          [
            "How will my information be used?",
            "We use your information to process your registration and keep you updated about MOVRR. Our privacy policy explains how we handle your data.",
          ],
        ],
        help: "Visit the help centre",
      };

  function chooseCity(city: string) {
    window.dispatchEvent(
      new CustomEvent("movrr:waitlist-city", { detail: city }),
    );
    document.getElementById("signup")?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <>
      <section className="bg-movrr-bg-canvas py-24 text-movrr-text-brand lg:py-36">
        <div className="movrr-shell">
          <h2 className="text-[clamp(2.5rem,5vw,5rem)] font-semibold leading-none tracking-[-0.04em]">
            {labels.cityTitle}
          </h2>
          <p className="mb-12 mt-5 max-w-xl text-base leading-relaxed text-movrr-text-brand/85">
            {labels.cityBody}
          </p>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {cities.map((city, i) => (
              <div
                key={city}
                className="relative flex min-h-64 flex-col justify-end overflow-hidden rounded-xl p-6"
              >
                <Image
                  src={`/images/waitlist/city-${cityImages[i]}-card.webp`}
                  alt=""
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 25vw"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
                <div className="relative text-white">
                  <h3 className="text-2xl font-semibold">{city}</h3>
                  <button
                    type="button"
                    onClick={() => chooseCity(city)}
                    className="mt-4 inline-flex items-center gap-2 rounded-full border border-white/50 px-4 py-2 text-sm font-medium hover:bg-white hover:text-black"
                  >
                    <CTAReveal>{labels.cityCta}</CTAReveal>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="bg-movrr-bg-soft py-24 lg:py-36">
        <div className="movrr-shell grid gap-10 lg:grid-cols-[minmax(0,0.72fr)_minmax(0,1.28fr)] lg:items-start lg:gap-16">
          <div className="lg:sticky lg:top-32">
            <h2 className="max-w-md text-[clamp(2.5rem,5vw,5rem)] font-semibold leading-none tracking-[-0.04em] text-movrr-text-brand">
              {labels.hardwareTitle}
            </h2>
            <p className="mt-6 max-w-sm text-base leading-relaxed text-movrr-text-brand/85">
              {labels.hardwareBody}
            </p>
            <p className="mt-6 max-w-sm text-xs leading-relaxed text-movrr-text-brand/85">
              {labels.hardwareNote}
            </p>
            <div className="mt-8 flex items-center gap-2">
              <button
                type="button"
                aria-label={labels.previous}
                onClick={() =>
                  setActiveHardware((index) => Math.max(0, index - 1))
                }
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-movrr-text-brand/25 text-movrr-text-brand transition-colors hover:bg-movrr-text-brand hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-movrr-text-brand"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label={labels.nextImage}
                onClick={() =>
                  setActiveHardware((index) =>
                    Math.min(hardwareImages.length - 1, index + 1),
                  )
                }
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-movrr-text-brand/25 text-movrr-text-brand transition-colors hover:bg-movrr-text-brand hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-movrr-text-brand"
              >
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
          <div>
            <div
              role="group"
              aria-label={nl ? "Bekijk de uitrusting" : "Explore the equipment"}
              className="flex aspect-square gap-1 overflow-hidden rounded-xl bg-movrr-bg-canvas sm:gap-2"
            >
              {hardwareImages.map((name, i) => (
                <button
                  key={name}
                  type="button"
                  aria-label={labels.hardwareNames[i]}
                  aria-pressed={i === activeHardware}
                  onMouseEnter={() => setActiveHardware(i)}
                  onFocus={() => setActiveHardware(i)}
                  onClick={() => setActiveHardware(i)}
                  className={`relative h-full min-w-0 overflow-hidden transition-[flex-grow] duration-700 ease-in-out motion-reduce:transition-none focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-white ${i === activeHardware ? "flex-[6_1_0%]" : "flex-[1_1_0%]"}`}
                >
                  <Image
                    src={`/images/waitlist/movrr-${name}-advertising.webp`}
                    alt=""
                    fill
                    sizes="(max-width: 1023px) 85vw, 55vw"
                    className="object-cover"
                  />
                  <span
                    aria-hidden="true"
                    className={`absolute inset-0 transition-colors duration-500 ${i === activeHardware ? "bg-black/0" : "bg-black/30"}`}
                  />
                </button>
              ))}
            </div>
            <p
              className="mt-4 text-sm font-semibold text-movrr-text-brand"
              aria-live="polite"
            >
              {labels.hardwareNames[activeHardware]}
            </p>
          </div>
        </div>
      </section>
      {children}
      <section className="bg-movrr-bg-canvas py-24 lg:py-32">
        <div className="movrr-shell">
          <h2 className="mb-12 max-w-3xl text-[clamp(2rem,4vw,4rem)] font-semibold leading-none tracking-[-0.04em] text-movrr-text-brand lg:mb-16">
            {labels.faq}
          </h2>
          <div className="border-t border-movrr-text-brand/60">
            {labels.questions.map(([question, answer], index) => (
              <details
                key={question}
                className="group border-b border-movrr-border-soft text-movrr-text-brand"
              >
                <summary className="flex min-h-20 cursor-pointer list-none items-center justify-between gap-6 py-6 text-left text-[clamp(1.05rem,1.5vw,1.3rem)] font-medium tracking-[-0.015em] [&::-webkit-details-marker]:hidden focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-movrr-text-brand">
                  <span>{question}</span>
                  <span
                    aria-hidden="true"
                    className="relative h-6 w-6 shrink-0 text-movrr-text-brand"
                  >
                    <span className="absolute left-0 top-1/2 h-px w-full bg-current" />
                    <span className="absolute left-1/2 top-0 h-full w-px bg-current transition-transform duration-300 group-open:rotate-90" />
                  </span>
                </summary>
                <p className="max-w-3xl pb-7 pr-10 text-base leading-relaxed text-movrr-text-brand/85">
                  {answer}
                  {index === labels.questions.length - 1 && (
                    <>
                      {" "}
                      <Link
                        href={withLocalePath(locale, "/privacy")}
                        className="font-medium text-movrr-text-brand underline underline-offset-4"
                      >
                        {nl
                          ? "Lees het privacybeleid"
                          : "Read the privacy policy"}
                      </Link>
                      .
                    </>
                  )}
                </p>
              </details>
            ))}
          </div>
          <Link
            href={withLocalePath(locale, "/help")}
            className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-movrr-text-brand underline underline-offset-4"
          >
            <CTAReveal>{labels.help}</CTAReveal>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </>
  );
}
