import type { Metadata } from "next";
import PrivacyContent from "@/components/marketing/privacy-content";

export const metadata: Metadata = {
  title: "นโยบายความเป็นส่วนตัว — RAG-Diary",
  robots: { index: false, follow: false },
};

/**
 * A server component so the title and the noindex rule stay in metadata; the copy itself
 * is a client component, because it follows the language switch.
 */
export default function PrivacyPage() {
  return <PrivacyContent />;
}
