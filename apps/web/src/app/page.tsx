import { LocaleProvider } from "@/lib/i18n/locale-context";
import { LandingPage } from "@/components/marketing/landing-page";

export default function MarketingPage() {
  return (
    <LocaleProvider>
      <LandingPage />
    </LocaleProvider>
  );
}
