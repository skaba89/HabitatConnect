"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowUpRight,
  Building2,
  Landmark,
  ShieldCheck,
  Users,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useLocale } from "@/lib/i18n/locale-context";

import { HousingHeroPhoto } from "./housing-hero-photo";
import { SiteHeader } from "./site-header";

const audienceIcons = [Users, Landmark, Building2, ShieldCheck];

export function LandingPage() {
  const { t } = useLocale();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [name, setName] = useState("");
  const [org, setOrg] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  function onContact(e: React.FormEvent) {
    e.preventDefault();
    const subject = encodeURIComponent(
      `HabitaLink 360 — contact${org ? ` · ${org}` : ""}`,
    );
    const body = encodeURIComponent(
      `Nom: ${name}\nOrganisation: ${org}\nE-mail: ${email}\n\n${message}`,
    );
    window.location.href = `mailto:contact@dsig-consulting.com?subject=${subject}&body=${body}`;
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-white focus:px-3 focus:py-2"
      >
        Aller au contenu
      </a>

      <SiteHeader />

      <main id="main">
      {/* UX01–03 Hero — visuel tours résidentielles contemporaines (Kipé / Conakry) */}
      <div className="relative isolate min-h-[min(100vh,52rem)] overflow-hidden text-white">
        <HousingHeroPhoto
          alt={t.hero.photoAlt}
          credit={t.hero.photoCredit}
        />
        <section
          className="relative z-10 hl-section flex min-h-[min(100svh,52rem)] items-center pb-16 pt-24 md:pb-24 md:pt-16"
          aria-labelledby="hero-title"
        >
          <div className="max-w-2xl pb-6">
            <p className="hl-eyebrow animate-fade-up text-mint">{t.hero.eyebrow}</p>
            <h1
              id="hero-title"
              className="font-heading animate-fade-up-delay mt-6 text-[clamp(2.6rem,8vw,4.75rem)] font-extrabold tracking-[-0.04em] text-white"
            >
              {t.hero.brand}{" "}
              <span className="text-mint">{t.hero.brandSuffix}</span>
            </h1>
            <div className="hl-gold-rule animate-fade-up-delay mt-6" />
            <p className="animate-fade-up-late mt-6 text-xl font-semibold tracking-tight text-white md:text-2xl">
              {t.hero.title}
            </p>
            <p className="animate-fade-up-late mt-4 max-w-lg text-[0.95rem] leading-relaxed text-white/75 md:text-base">
              {t.hero.lead}
            </p>
            <div className="animate-fade-up-late mt-9 flex flex-wrap gap-3">
              <Button
                size="lg"
                nativeButton={false}
                className="hl-cta-primary h-12 px-6"
                render={<Link href="/inscription" />}
              >
                {t.hero.ctaCitizen}
                <ArrowUpRight className="ml-1.5 h-4 w-4" />
              </Button>
              <Button
                size="lg"
                nativeButton={false}
                className="hl-cta-ghost h-12 px-6"
                render={<Link href="/connexion" />}
              >
                {t.hero.ctaInstitution}
              </Button>
            </div>
            <p className="mt-8 text-xs font-semibold uppercase tracking-[0.12em] text-white/45">
              {t.hero.note}
            </p>
          </div>
        </section>
      </div>

      {/* UX04 Modules */}
      <section id="solutions" className="border-b border-border/70 py-20 md:py-24">
        <div className="hl-section">
          <p className="hl-eyebrow text-brand">{t.modules.eyebrow}</p>
          <h2 className="font-heading mt-4 max-w-3xl text-3xl font-bold text-brand-deep md:text-4xl">
            {t.modules.title}
          </h2>
          <p className="mt-4 max-w-2xl text-muted-foreground">{t.modules.lead}</p>
          <ul className="mt-12 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {t.modules.items.map((item) => (
              <li key={item.title} className="border-t border-border pt-5">
                <h3 className="font-heading text-lg font-bold text-brand-deep">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {item.body}
                </p>
                <Link
                  href={item.href}
                  className="mt-4 inline-flex items-center text-sm font-bold text-brand underline-offset-4 hover:underline"
                >
                  {t.modules.access}
                  <ArrowUpRight className="ml-1 h-3.5 w-3.5" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* UX05 Parcours */}
      <section id="parcours" className="border-b border-border/70 bg-white py-20 md:py-24">
        <div className="hl-section">
          <p className="hl-eyebrow text-brand">{t.journey.eyebrow}</p>
          <h2 className="font-heading mt-4 max-w-3xl text-3xl font-bold text-brand-deep md:text-4xl">
            {t.journey.title}
          </h2>
          <p className="mt-4 max-w-2xl text-muted-foreground">{t.journey.lead}</p>
          <ol className="mt-12 grid gap-8 md:grid-cols-5">
            {t.journey.steps.map((step, i) => (
              <li key={step.title} className="relative">
                <span className="font-heading text-3xl font-extrabold text-brand">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-3 font-heading text-base font-bold text-brand-deep">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {step.body}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Audiences */}
      <section id="acteurs" className="border-b border-border/70 py-20 md:py-24">
        <div className="hl-section">
          <p className="hl-eyebrow text-brand">{t.audiences.eyebrow}</p>
          <h2 className="font-heading mt-4 max-w-3xl text-3xl font-bold text-brand-deep md:text-4xl">
            {t.audiences.title}
          </h2>
          <p className="mt-4 max-w-2xl text-muted-foreground">{t.audiences.lead}</p>
          <ul className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {t.audiences.items.map((item, i) => {
              const Icon = audienceIcons[i] ?? Users;
              return (
                <li key={item.title}>
                  <Icon className="h-5 w-5 text-brand" aria-hidden />
                  <h3 className="mt-4 font-heading text-lg font-bold text-brand-deep">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {item.body}
                  </p>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Présence internationale */}
      <section id="presence" className="border-b border-border/70 bg-white py-20 md:py-24">
        <div className="hl-section">
          <p className="hl-eyebrow text-brand">{t.presence.eyebrow}</p>
          <h2 className="font-heading mt-4 max-w-3xl text-3xl font-bold text-brand-deep md:text-4xl">
            {t.presence.title}
          </h2>
          <p className="mt-4 max-w-2xl text-muted-foreground">{t.presence.lead}</p>
          <ul className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {t.presence.items.map((item) => (
              <li key={item.title} className="border-t border-border pt-5">
                <h3 className="font-heading text-lg font-bold text-brand-deep">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {item.body}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Trust */}
      <section className="border-b border-border/70 bg-[#092820] py-20 text-white md:py-24">
        <div className="hl-section">
          <p className="hl-eyebrow text-mint">{t.trust.eyebrow}</p>
          <h2 className="font-heading mt-4 max-w-3xl text-3xl font-bold md:text-4xl">
            {t.trust.title}
          </h2>
          <ul className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {t.trust.items.map((item) => (
              <li key={item.title} className="border-t border-white/15 pt-5">
                <h3 className="font-heading text-base font-bold text-mint">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-white/65">
                  {item.body}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* DSIG */}
      <section id="dsig" className="border-b border-border/70 py-20 md:py-24">
        <div className="hl-section grid gap-10 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
          <div>
            <p className="hl-eyebrow text-brand">{t.dsig.eyebrow}</p>
            <h2 className="font-heading mt-4 max-w-3xl text-3xl font-bold text-brand-deep md:text-4xl">
              {t.dsig.title}
            </h2>
            <p className="mt-4 max-w-2xl text-muted-foreground">{t.dsig.body}</p>
            <a
              href="https://dsig-consulting.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex items-center font-bold text-brand underline-offset-4 hover:underline"
            >
              {t.dsig.link}
              <ArrowUpRight className="ml-1 h-4 w-4" />
            </a>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {t.dsig.principles.map((p) => (
              <li
                key={p}
                className="border-l-2 border-gold pl-4 text-sm font-semibold text-brand-deep"
              >
                {p}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* UX07 Contact */}
      <section id="contact" className="border-b border-border/70 bg-white py-20 md:py-24">
        <div className="hl-section grid gap-12 lg:grid-cols-2">
          <div>
            <p className="hl-eyebrow text-brand">{t.contact.eyebrow}</p>
            <h2 className="font-heading mt-4 text-3xl font-bold text-brand-deep md:text-4xl">
              {t.contact.title}
            </h2>
            <p className="mt-4 max-w-md text-muted-foreground">{t.contact.lead}</p>
            <p className="mt-8 text-sm font-bold text-brand-deep">
              {t.contact.emailLabel}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">{t.contact.location}</p>
          </div>
          <form onSubmit={onContact} className="space-y-4" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="c-name">{t.contact.name}</Label>
                <Input
                  id="c-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-11 rounded-xl"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="c-org">{t.contact.org}</Label>
                <Input
                  id="c-org"
                  value={org}
                  onChange={(e) => setOrg(e.target.value)}
                  className="h-11 rounded-xl"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="c-email">{t.contact.email}</Label>
              <Input
                id="c-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11 rounded-xl"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="c-message">{t.contact.message}</Label>
              <Textarea
                id="c-message"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="min-h-28 rounded-xl"
                required
              />
            </div>
            <Button type="submit" className="hl-cta-header h-11 px-6">
              {t.contact.submit}
            </Button>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {t.contact.note}
            </p>
          </form>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-20 md:py-24">
        <div className="hl-section max-w-3xl">
          <p className="hl-eyebrow text-brand">{t.faq.eyebrow}</p>
          <h2 className="font-heading mt-4 text-3xl font-bold text-brand-deep md:text-4xl">
            {t.faq.title}
          </h2>
          <div className="mt-10 divide-y divide-border border-y border-border">
            {t.faq.items.map((item, i) => {
              const open = openFaq === i;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    className="flex w-full items-start justify-between gap-4 py-5 text-left"
                    aria-expanded={open}
                    onClick={() => setOpenFaq(open ? null : i)}
                  >
                    <span className="font-heading text-base font-bold text-brand-deep">
                      {item.q}
                    </span>
                    <span className="mt-1 text-brand" aria-hidden>
                      {open ? "−" : "+"}
                    </span>
                  </button>
                  {open ? (
                    <p className="pb-5 text-sm leading-relaxed text-muted-foreground">
                      {item.a}
                    </p>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <footer className="border-t border-border bg-[#092820] py-12 text-white">
        <div className="hl-section grid gap-8 md:grid-cols-[1.2fr_1fr]">
          <div>
            <p className="font-heading text-xl font-bold">{t.footer.product}</p>
            <p className="mt-2 text-sm text-white/60">{t.footer.editor}</p>
          </div>
          <div className="text-sm text-white/55 md:text-right">
            <p>{t.footer.rights}</p>
            <p className="mt-2">{t.footer.privacy}</p>
            <p className="mt-2">{t.footer.legal}</p>
          </div>
        </div>
      </footer>
      </main>
    </div>
  );
}
