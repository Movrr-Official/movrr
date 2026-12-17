import { Column, Row, Section, Text } from "@react-email/components";
import { BaseEmail, MutedNote, appUrl, colors } from "./_components/base-email";
import type { WaitlistInput } from "@/lib/waitlist/schema";
import type { Locale } from "@/lib/i18n/config";
import { withLocalePath } from "@/lib/i18n/routing";

interface Props {
  data: WaitlistInput;
  locale: Locale;
}

const messages = {
  en: {
    rider: {
      intro: "You’re signed up for rider updates from MOVRR.",
      steps: [
        "We’ll keep you posted about riding with MOVRR in your city.",
        "Get the app to track your rides and see which campaigns, community rides and rewards are available to you.",
      ],
    },
    brand: {
      intro: "We’ve received your interest in running a campaign with MOVRR.",
      steps: [
        "We’ll review your registration and get in touch if there’s a campaign fit.",
        "We can discuss campaign formats, timing and reporting based on verified ride data.",
      ],
    },
    partner: {
      intro: "We’ve received your interest in working with MOVRR.",
      steps: [
        "We’ll review your registration and get in touch if there’s a fit.",
        "We’ll discuss the technical requirements and commercial terms with you directly.",
      ],
    },
  },
  nl: {
    rider: {
      intro: "Je bent aangemeld voor updates voor fietsers van MOVRR.",
      steps: [
        "We houden je op de hoogte van fietsen met MOVRR in jouw stad.",
        "Download de app om je ritten bij te houden en te zien welke campagnes, groepsritten en beloningen voor jou beschikbaar zijn.",
      ],
    },
    brand: {
      intro: "We hebben je interesse in een campagne met MOVRR ontvangen.",
      steps: [
        "We bekijken je aanmelding en nemen contact op als er een passende campagne is.",
        "We kunnen campagnevormen, planning en rapportage op basis van geverifieerde ritgegevens met je bespreken.",
      ],
    },
    partner: {
      intro: "We hebben je interesse in een samenwerking met MOVRR ontvangen.",
      steps: [
        "We bekijken je aanmelding en nemen contact op als er een passende mogelijkheid is.",
        "We bespreken de technische vereisten en commerciële afspraken rechtstreeks met je.",
      ],
    },
  },
} as const;

function confirmationCopy({ data, locale }: Props) {
  const nl = locale === "nl";
  const rider = data.audience === "rider";
  const firstName = data.name.split(" ")[0];

  return {
    ...messages[locale][data.audience],
    title: nl ? `Bedankt, ${firstName}.` : `Thanks, ${firstName}.`,
    preview: nl ? "Je aanmelding voor stadsupdates is binnen." : "You’re signed up for MOVRR City Updates.",
    nextLabel: nl ? "Hoe gaat het verder?" : "What happens next",
    actionLabel: rider
      ? (nl ? "Download de app" : "Get the app")
      : (nl ? "Bekijk hoe MOVRR werkt" : "See how MOVRR works"),
    actionUrl: appUrl(rider ? withLocalePath(locale, "/app") : withLocalePath(locale, "/how-it-works")),
  };
}

export function WaitlistConfirmation({ data, locale }: Props) {
  const content = confirmationCopy({ data, locale });
  const isDutch = locale === "nl";
  const audienceLabel = isDutch
    ? { rider: "fietser", brand: "merk", partner: "partner" }[data.audience]
    : data.audience;

  return (
    <BaseEmail
      locale={locale}
      previewText={content.preview}
      title={content.title}
      intro={content.intro}
      actionLabel={content.actionLabel}
      actionUrl={content.actionUrl}
    >
      {/* What happens next */}
      <Section style={{ margin: "24px 0 0" }}>
        <Text
          style={{
            margin: "0 0 14px",
            fontSize: "11px",
            fontWeight: "700",
            letterSpacing: "0.08em",
            textTransform: "uppercase" as const,
            color: colors.textFaint,
          }}
        >
          {content.nextLabel}
        </Text>
        {content.steps.map((step, i) => (
          <Section key={i} style={{ margin: "0 0 10px" }}>
            <Row>
              <Column
                style={{
                  width: "32px",
                  verticalAlign: "top",
                  paddingTop: "1px",
                }}
              >
                <Text
                  style={{
                    margin: "0",
                    fontSize: "12px",
                    fontWeight: "700",
                    lineHeight: "22px",
                    color: colors.accentGreen,
                  }}
                >
                  {String(i + 1).padStart(2, "0")}
                </Text>
              </Column>
              <Column style={{ verticalAlign: "top" }}>
                <Text
                  style={{
                    margin: "0",
                    fontSize: "14px",
                    lineHeight: "22px",
                    color: colors.textBrand,
                  }}
                >
                  {step}
                </Text>
              </Column>
            </Row>
          </Section>
        ))}
      </Section>

      <MutedNote>
        {isDutch ? "Aangemeld als" : "Registered as a"} {audienceLabel}
        {data.city ? ` · ${data.city}` : ""} · {data.email}
      </MutedNote>
    </BaseEmail>
  );
}

export function waitlistConfirmationText({ data, locale }: Props) {
  const content = confirmationCopy({ data, locale });
  const details = [data.city, data.email].filter(Boolean).join(" · ");

  return [
    content.title,
    "",
    content.intro,
    "",
    content.nextLabel,
    ...content.steps.map((step, index) => `${index + 1}. ${step}`),
    "",
    `${content.actionLabel}: ${content.actionUrl}`,
    "",
    details,
  ].join("\n");
}
