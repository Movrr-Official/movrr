import type { Locale } from "@/lib/i18n/config";
import { getPageKeyFromPathname, localizedUrl } from "@/lib/seo/site";
import { PAGE_PATHS, type PageKey } from "@/locales/types";

// Only explicitly listed public pages can be shared with a provider.
const topics: Partial<Record<PageKey, Record<Locale, string>>> = {
  home: {
    en: "Explain what MOVRR does for cyclists and brands.",
    nl: "Leg uit wat MOVRR doet voor fietsers en merken.",
  },
  howItWorks: {
    en: "Explain step by step how MOVRR verifies rides and awards points.",
    nl: "Leg stap voor stap uit hoe MOVRR ritten controleert en punten toekent.",
  },
  riders: {
    en: "Explain how to start riding with MOVRR and which activities are optional.",
    nl: "Leg uit hoe je met MOVRR begint met fietsen en welke activiteiten vrijwillig zijn.",
  },
  brands: {
    en: "Explain how brands can run a cycling campaign with MOVRR and measure its reach.",
    nl: "Leg uit hoe merken met MOVRR een fietscampagne opzetten en het bereik meten.",
  },
  rewards: {
    en: "Explain how cyclists earn MOVRR Points. Distinguish earning points from redeeming them.",
    nl: "Leg uit hoe fietsers MOVRR Points verdienen. Maak onderscheid tussen punten verdienen en inwisselen.",
  },
  events: { en: "Describe the MOVRR events shown, dates, meeting points and how to join. Do not invent availability.", nl: "Beschrijf de getoonde MOVRR-evenementen, data, verzamelplekken en hoe je meedoet. Verzin geen beschikbaarheid." },
  marketplace: {
    en: "Describe the MOVRR Marketplace and its current launch status. Only describe a reward as redeemable if the page explicitly confirms this.",
    nl: "Beschrijf de MOVRR Marketplace en geef aan of deze al geopend is. Zeg alleen dat je punten voor een beloning kunt inwisselen als de pagina dit uitdrukkelijk bevestigt.",
  },
  app: {
    en: "Explain what the MOVRR app does and how to download it and record a first ride.",
    nl: "Leg uit wat de MOVRR-app doet, hoe je de app downloadt en je eerste rit registreert.",
  },
  waitlist: {
    en: "Explain what MOVRR city updates cover and how to sign up.",
    nl: "Leg uit waar de stadsupdates van MOVRR over gaan en hoe je je aanmeldt.",
  },
  about: {
    en: "Describe why MOVRR was founded and what it aims to change in cities.",
    nl: "Beschrijf waarom MOVRR is opgericht en wat het in steden wil veranderen.",
  },
  partners: {
    en: "Explain who can partner with MOVRR and how to get started.",
    nl: "Leg uit wie met MOVRR kan samenwerken en hoe je begint.",
  },
  careers: {
    en: "Describe working at MOVRR and how to express interest. Mention only confirmed vacancies.",
    nl: "Beschrijf hoe het is om bij MOVRR te werken en hoe je interesse toont. Noem alleen bevestigde vacatures.",
  },
  blog: {
    en: "Summarise the topics covered on the MOVRR blog without inferring unpublished details.",
    nl: "Vat de onderwerpen van de MOVRR-blog samen zonder ongepubliceerde details in te vullen.",
  },
  press: {
    en: "Summarise MOVRR’s press information and media contact options.",
    nl: "Vat de persinformatie van MOVRR samen en vermeld hoe journalisten contact kunnen opnemen.",
  },
  help: {
    en: "Summarise the main MOVRR support topics and how to get help.",
    nl: "Vat de belangrijkste hulpvragen over MOVRR samen en leg uit waar je hulp krijgt.",
  },
  feedback: {
    en: "Explain how to share feedback with MOVRR and when an email address is optional.",
    nl: "Leg uit hoe je feedback aan MOVRR geeft en wanneer een e-mailadres optioneel is.",
  },
  contact: {
    en: "Explain how riders, brands and partners can contact the right MOVRR team.",
    nl: "Leg uit hoe fietsers, merken en partners het juiste team bij MOVRR bereiken.",
  },
  accessibility: {
    en: "Summarise MOVRR’s accessibility measures and how to report a barrier.",
    nl: "Vat de toegankelijkheidsmaatregelen van MOVRR samen en leg uit hoe je een probleem meldt.",
  },
};

const providers = [
  { name: "Claude", icon: "claude", url: "https://claude.ai/new" },
  { name: "ChatGPT", icon: "openai", url: "https://chatgpt.com/" },
  {
    name: "Google AI Mode",
    icon: "googlegemini",
    url: "https://www.google.com/search?udm=50",
  },
] as const;

export function getSummaryLinks(pathname: string, locale: Locale) {
  const page = getPageKeyFromPathname(pathname);
  if (!page || !topics[page]) return null;

  const source = localizedUrl(locale, PAGE_PATHS[page]);
  const instruction =
    locale === "nl"
      ? "Geef een korte samenvatting in het Nederlands. Gebruik alleen deze pagina. Als je die niet kunt lezen, zeg dat dan."
      : "Give a short summary in English. Use only this page. If you cannot read it, say so.";
  const prompt = `${topics[page][locale]} ${instruction} ${source}`;
  const links = providers.map(({ name, icon, url }) => {
    const target = new URL(url);
    target.searchParams.set("q", prompt);
    return { name, icon, href: target.href };
  });
  return { page, links };
}
