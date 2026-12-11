import Image from "next/image";

type HousingHeroPhotoProps = {
  alt: string;
  credit: string;
  creditHref?: string;
};

/** Visuel habitat contemporain type Kipé / Conakry (tours résidentielles modernes). */
export function HousingHeroPhoto({
  alt,
  credit,
  creditHref,
}: HousingHeroPhotoProps) {
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden={false}>
      <Image
        src="/images/guinea/plaza-center-towers-hero.webp"
        alt={alt}
        fill
        priority
        sizes="100vw"
        className="object-cover object-[58%_42%]"
      />
      {/* Lisibilité du texte : voile DSIG à gauche, façade visible à droite / en mobile */}
      <div
        className="absolute inset-0 bg-gradient-to-r from-[#061910]/[92%] via-[#092820]/[68%] to-[#092820]/[28%] md:via-[#092820]/[55%] md:to-[#092820]/[18%]"
        aria-hidden
      />
      <div
        className="absolute inset-0 bg-gradient-to-t from-[#061910]/[50%] via-[#061910]/[12%] to-[#061910]/[28%] md:via-transparent md:to-[#061910]/[30%]"
        aria-hidden
      />
      <p className="pointer-events-auto absolute bottom-3 right-4 z-20 max-w-[min(100%,18rem)] text-right text-[0.65rem] leading-snug text-white/55 md:bottom-5 md:right-8">
        {creditHref ? (
          <a
            href={creditHref}
            target="_blank"
            rel="noopener noreferrer"
            className="underline-offset-2 hover:text-white/80 hover:underline"
          >
            {credit}
          </a>
        ) : (
          <span>{credit}</span>
        )}
      </p>
    </div>
  );
}
