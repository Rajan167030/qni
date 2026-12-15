export type QngSocialLinkId = "discord" | "instagram" | "whatsapp" | "slack";

export interface QngSocialLink {
  id: QngSocialLinkId;
  name: string;
  label: string;
  href: string;
}

/**
 * Community & social links shown after Winter School registration and
 * included in the confirmation email's "Follow us" section.
 */
export const WINTER_SCHOOL_SOCIAL_LINKS: readonly QngSocialLink[] = [
  {
    id: "discord",
    name: "Discord",
    label: "Join our Discord",
    href: "https://discord.gg/Cj2RdxQ3E",
  },
  {
    id: "instagram",
    name: "Instagram",
    label: "Follow us on Instagram",
    href: "https://www.instagram.com/qnexusglobal_?gwpx=Z3o1eHJhMWEzOGZh",
  },
  {
    id: "whatsapp",
    name: "WhatsApp",
    label: "Join our WhatsApp channel",
    href: "https://chat.whatsapp.com/KsXX9PhuNIJ2hsJF3RGBxg?s=cl&p=i&iam=2",
  },
  {
    id: "slack",
    name: "Slack",
    label: "Join our Slack workspace",
    href: "https://join.slack.com/t/quantumnexusglobal/shared_invite/zt-4hlw3d55z-YJe8ryIFHE04awSIcZhFGw",
  },
] as const;
