import { Instagram, Linkedin } from "lucide-react";
import { TikTokIcon } from "@/components/icons/MovrrIcons";
import { socialProfiles } from "@/lib/social-profiles";

const icons = { Instagram, TikTok: TikTokIcon, LinkedIn: Linkedin };

function socialLink(label: keyof typeof socialProfiles) {
  return { label, href: socialProfiles[label], icon: icons[label] };
}

const instagram = socialLink("Instagram");
const tiktok = socialLink("TikTok");
const linkedin = socialLink("LinkedIn");

export const footerSocialLinks = [linkedin, instagram, tiktok];
export const signupSocialLinks = [instagram, tiktok, linkedin];
