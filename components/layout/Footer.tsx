"use client";

import Image from "next/image";
import { CTAReveal } from "@/components/motion/MarketingMotion";
import Link from "next/link";
import { Instagram, Linkedin, ArrowRight, ArrowBigUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { LanguageSwitcher } from "@/components/i18n/LanguageSwitcher";
import { useCommonCopy } from "@/components/i18n/CommonCopyProvider";
import { withLocalePath } from "@/lib/i18n/routing";
import { TikTokIcon } from "@/components/icons/MovrrIcons";
import { PAGE_PATHS } from "@/locales/types";
import { FooterRide } from "@/components/layout/FooterRide";
import { AISummaryLinks } from "@/components/layout/AISummaryLinks";
import { useIsMobile } from "@/hooks/useMobile";
import scrollStyles from "@/components/ui/scroll-cue.module.css";

interface FooterProps {
  cta?: boolean; // Whether to show the CTA strip
}

const socialLinks = [
  {
    icon: Linkedin,
    href: "https://www.linkedin.com/showcase/movrr.app/",
    label: "LinkedIn",
  },
  {
    icon: Instagram,
    href: "https://www.instagram.com/movrr.app/",
    label: "Instagram",
  },
  {
    icon: TikTokIcon,
    href: "https://www.tiktok.com/@movrr.app",
    label: "TikTok",
  },
];

export function Footer({ cta = true }: FooterProps) {
  const { locale, copy } = useCommonCopy();
  const isMobile = useIsMobile();
  const summaryLinks = <AISummaryLinks key="summary" />;
  const footerLinks = [
    {
      title: copy.footer.sectionPlatform,
      links: [
        [copy.navigation.howItWorks, "/how-it-works"],
        [copy.navigation.rewards, "/rewards"],
        ["Marketplace", PAGE_PATHS.marketplace],
        [locale === "nl" ? "Evenementen" : "Events", PAGE_PATHS.events],
        [copy.navigation.brands, "/brands"],
        [copy.navigation.riders, "/riders"],
        [locale === "nl" ? "De MOVRR app" : "The MOVRR app", "/app"],
      ],
    },
    {
      title: copy.footer.sectionCompany,
      links: [
        [copy.footer.about, "/about"],
        [copy.footer.careers, "/careers"],
        [copy.footer.press, "/press"],
        [copy.footer.contact, "/contact"],
      ],
    },
    {
      title: copy.footer.sectionResources,
      links: [
        [copy.footer.help, "/help"],
        [copy.footer.blog, "/blog"],
        [copy.footer.partners, "/partners"],
        [locale === "nl" ? "Updates voor jouw stad" : "City updates", PAGE_PATHS.waitlist],
      ],
    },
    {
      title: copy.footer.sectionLegal,
      links: [
        [copy.footer.privacy, "/privacy"],
        [copy.footer.terms, "/terms"],
        [copy.footer.cookies, "/cookies"],
        [copy.footer.deleteAccount, "/account-deletion"],
      ],
    },
  ] as const;
  return (
    <footer
      id="contact"
      className="bg-movrr-bg-ink border-t border-movrr-text-inverse/10"
    >
      {/* CTA Strip */}
      {cta && (
        <div>
          <div className="px-6 py-20 lg:px-12 lg:py-28">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between lg:gap-16"
            >
              <div>
                <h2 className="text-[clamp(2rem,3.5vw,4rem)] font-semibold leading-[0.95] tracking-[-0.04em] text-movrr-text-inverse">
                  {copy.footer.ctaTitle}
                </h2>
                <p className="mt-4 max-w-md text-base leading-relaxed text-movrr-text-inverse/55">
                  {copy.footer.ctaBody}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-3">
                <Button
                  className="group h-12 rounded-lg border border-movrr-text-inverse/30 bg-movrr-bg-glass px-7 text-sm font-semibold text-movrr-text-brand hover:bg-movrr-bg-elevated"
                  asChild
                >
                  <Link href={withLocalePath(locale, "/app")}>
                    <CTAReveal>{copy.footer.startEarning}</CTAReveal>
                    <ArrowRight className="ml-2 h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:rotate-45" />
                  </Link>
                </Button>
                <Button
                  variant="outline"
                  className="h-12 rounded-lg border-movrr-text-inverse/20 bg-transparent px-7 text-sm font-medium text-movrr-text-inverse hover:bg-movrr-text-inverse/10 hover:text-movrr-green-text transition-colors"
                  asChild
                >
                  <Link href={withLocalePath(locale, "/contact")}>
                    <CTAReveal>{copy.footer.talkToSales}</CTAReveal>
                  </Link>
                </Button>
              </div>
            </motion.div>
          </div>
        </div>
      )}

      {/* Main Footer Content */}
      <div className="px-6 lg:px-12 pt-14 pb-18 lg:pb-9 lg:pt-16">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-8 lg:gap-12 pb-8 lg:pb-12">
          {/* Brand Column */}
          <div className="col-span-2 md:col-span-3 lg:col-span-2">
            <Link href={withLocalePath(locale, "/")} className="flex items-center gap-3 mb-5">
              <Image
                src="/logo/icon-no-bg-white.png"
                alt=""
                width={30}
                height={30}
                className="h-[1.7rem] w-[1.7rem] object-contain"
              />
              <span className="text-lg font-semibold text-movrr-text-inverse tracking-tight">
                {copy.branding.wordmark}
              </span>
            </Link>
            <p className="text-sm text-movrr-text-inverse/60 leading-relaxed max-w-xs mb-7">
              {copy.footer.tagline}
            </p>
            <div className="flex items-center gap-3">
              {socialLinks.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-9 h-9 rounded-lg bg-movrr-text-inverse/5 flex items-center justify-center hover:bg-movrr-text-inverse/10 transition-colors"
                  aria-label={social.label}
                >
                  <social.icon className="w-4 h-4 text-movrr-text-inverse/60" />
                </a>
              ))}
            </div>
          </div>

          {/* Link Columns */}
          {footerLinks.map((section) => (
            <nav key={section.title} aria-label={section.title}>
              <h2 className="text-xs font-semibold text-movrr-text-inverse/80 uppercase tracking-wider mb-4">
                {section.title}
              </h2>
              <ul className="space-y-2.5">
                {section.links.map(([label, href]) => (
                  <li key={href}>
                    <Link
                      href={withLocalePath(locale, href)}
                      className="text-sm text-movrr-text-inverse/75 hover:text-movrr-text-inverse transition-colors"
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="flex justify-end">
          <a
            href="#page-top"
            aria-label={copy.footer.backToTop}
            className={`${scrollStyles.cue} ${scrollStyles.outline}`}
          >
            <ArrowBigUp size={24} strokeWidth={0.8} aria-hidden="true" />
          </a>
        </div>

        <FooterRide />

        {/* Clear the floating cookie control below the links on small screens
            and beside the copyright on desktop. */}
        <div className="pt-7 flex flex-col lg:flex-row justify-between items-center gap-4 lg:pl-10">
          <p className="text-xs text-movrr-text-inverse/60">
            &copy; {new Date().getFullYear()} {copy.footer.copyright}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-3 sm:gap-x-8 xl:gap-x-10">
            <div className="flex items-center gap-5 sm:gap-6 text-xs text-movrr-text-inverse/60">
              <Link
                href={withLocalePath(locale, "/accessibility")}
                className="hover:text-movrr-text-inverse/80 transition-colors"
              >
                {copy.footer.accessibility}
              </Link>
              <Link
                href={withLocalePath(locale, "/sitemap-page")}
                className="hover:text-movrr-text-inverse/80 transition-colors"
              >
                {copy.footer.sitemap}
              </Link>
            </div>
            {/* Keep keyboard traversal in the same order as the responsive rows. */}
            {!isMobile && summaryLinks}
            <LanguageSwitcher labels={copy.languageSwitcher} inverted />
            {isMobile && summaryLinks}
          </div>
        </div>
      </div>
    </footer>
  );
}
