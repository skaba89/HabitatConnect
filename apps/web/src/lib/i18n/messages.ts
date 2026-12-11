export type Locale = "fr" | "en";

export const messages = {
  fr: {
    nav: {
      solutions: "Solutions",
      parcours: "Parcours",
      acteurs: "Acteurs",
      dsig: "DSIG",
      contact: "Contact",
      faq: "FAQ",
      login: "Connexion",
      register: "Ouvrir un compte",
      menu: "Menu",
    },
    hero: {
      eyebrow: "DSIG Consulting · Guinée",
      brand: "HabitaLink",
      brandSuffix: "360",
      title: "Le logement accessible. Le financement maîtrisé.",
      lead:
        "Plateforme institutionnelle pour le cycle de vie du financement du logement — de la demande citoyenne au patrimoine.",
      ctaCitizen: "Portail citoyen",
      ctaInstitution: "Espace institutionnel",
      note: "Environnement de démonstration privée · données synthétiques",
      photoAlt:
        "Tours résidentielles modernes à Conakry — façades claires, balcons vitrés et jardins tropicaux",
      photoCredit:
        "Visuel habitat contemporain · Kipé / Conakry (style Plaza Center)",
    },
    modules: {
      eyebrow: "Solutions disponibles",
      title: "Modules réellement déployés en démonstration",
      lead:
        "Seules les capacités présentes dans cette instance sont listées. Aucune fonctionnalité fictive.",
      access: "Accéder",
      items: [
        {
          title: "Parcours citoyen",
          body: "Inscription, dépôt de demande, pièces, simulation et suivi.",
          href: "/inscription",
        },
        {
          title: "Instruction",
          body: "File d’attente, éligibilité versionnée, documents et réclamations.",
          href: "/connexion",
        },
        {
          title: "Finance & garanties",
          body: "Portefeuille, échéanciers Decimal GNF, garanties et simulations.",
          href: "/connexion",
        },
        {
          title: "Banque partenaire",
          body: "Espace dédié pour le suivi institutionnel des dossiers bancaires.",
          href: "/connexion",
        },
        {
          title: "Direction & BI",
          body: "Cockpit de lecture seule — pipeline, risque et portefeuille.",
          href: "/connexion",
        },
        {
          title: "Foncier & patrimoine",
          body: "Registre, carte SVG Guinée, logements et attributions HITL.",
          href: "/connexion",
        },
      ],
    },
    journey: {
      eyebrow: "Parcours de financement",
      title: "De la demande à l’attribution",
      lead: "Un enchaînement métier contrôlé, auditable et multi-espace.",
      steps: [
        { title: "Demande", body: "Le citoyen crée son dossier et dépose ses pièces." },
        { title: "Instruction", body: "L’agent vérifie l’éligibilité et complète le dossier." },
        { title: "Financement", body: "Structuration, garanties et échéanciers en GNF." },
        { title: "Décision", body: "Pilotage direction / banque sur données de démonstration." },
        { title: "Patrimoine", body: "Suivi des logements et attributions sous contrôle humain." },
      ],
    },
    audiences: {
      eyebrow: "Acteurs",
      title: "Conçu pour l’écosystème du logement",
      lead: "Chaque espace respecte des autorisations distinctes et l’isolation multi-organisation.",
      items: [
        { title: "Citoyens", body: "Accès autonome au dossier et au suivi." },
        { title: "Administrations", body: "Instruction, contrôle et décision." },
        { title: "Institutions financières", body: "Lecture portefeuille et coordination." },
        { title: "Promoteurs & foncier", body: "Programmes, lots, parcelles et patrimoine." },
      ],
    },
    trust: {
      eyebrow: "Réassurance",
      title: "Preuves, pas de promesses marketing",
      items: [
        {
          title: "Données synthétiques",
          body: "Aucune donnée personnelle réelle dans cet environnement de recette.",
        },
        {
          title: "Multi-tenant & RLS",
          body: "Isolation organisationnelle prouvée en CI sous rôle applicatif.",
        },
        {
          title: "Décimal GNF",
          body: "Montants financiers traités en Decimal — pas de flottants métier.",
        },
        {
          title: "Sans affiliation revendiquée",
          body: "Aucune mention de partenariat institutionnel non contractualisé.",
        },
      ],
    },
    dsig: {
      eyebrow: "Éditeur",
      title: "Conçu et développé par DSIG Consulting",
      body: "DataSphere Innovation Guinée — conseil et ingénierie numérique : data, IA, architecture SaaS, cybersécurité, finance et performance.",
      link: "Visiter dsig-consulting.com",
      principles: [
        "Accessibilité et contexte guinéen",
        "Sécurité et protection des données",
        "Interopérabilité et réversibilité",
        "Transfert de compétences",
      ],
    },
    contact: {
      eyebrow: "Contact institutionnel",
      title: "Écrire à DSIG Consulting",
      lead: "Pour une mission en régie, un projet au forfait ou un cadrage HabitaLink. Ne transmettez pas de données sensibles.",
      name: "Nom",
      org: "Organisation",
      email: "E-mail professionnel",
      message: "Message",
      submit: "Préparer l’e-mail",
      note: "Le formulaire ouvre votre client mail vers contact@dsig-consulting.com — aucun envoi serveur public.",
      emailLabel: "contact@dsig-consulting.com",
      location: "Conakry, Guinée · France",
    },
    faq: {
      eyebrow: "FAQ",
      title: "Questions fréquentes",
      items: [
        {
          q: "Puis-je obtenir une démonstration publique ?",
          a: "Non. HabitaLink 360 est présenté en démonstration privée contrôlée, sans accès public ouvert.",
        },
        {
          q: "Les chiffres affichés sont-ils réels ?",
          a: "Non. Les jeux de données sont synthétiques et destinés à la recette fonctionnelle.",
        },
        {
          q: "HabitaLink est-il partenaire d’un organisme public nommé ?",
          a: "Aucune affiliation n’est revendiquée tant qu’elle n’est pas contractualisée.",
        },
        {
          q: "Qui édite la plateforme ?",
          a: "DSIG Consulting — DataSphere Innovation Guinée.",
        },
        {
          q: "Quels espaces sont disponibles ?",
          a: "Citoyen, instructeur, finance, banque, direction, promoteur, foncier, patrimoine et admin — selon le compte de démo.",
        },
      ],
    },
    footer: {
      product: "HabitaLink 360",
      editor: "DSIG Consulting",
      rights: "Démonstration privée · tous droits réservés",
      privacy: "Données synthétiques uniquement",
      legal: "Sans certification réglementaire revendiquée",
    },
  },
  en: {
    nav: {
      solutions: "Solutions",
      parcours: "Journey",
      acteurs: "Actors",
      dsig: "DSIG",
      contact: "Contact",
      faq: "FAQ",
      login: "Sign in",
      register: "Create account",
      menu: "Menu",
    },
    hero: {
      eyebrow: "DSIG Consulting · Guinea",
      brand: "HabitaLink",
      brandSuffix: "360",
      title: "Accessible housing. Controlled financing.",
      lead:
        "Institutional platform for the housing-finance lifecycle — from citizen application to property portfolio.",
      ctaCitizen: "Citizen portal",
      ctaInstitution: "Institutional space",
      note: "Private demonstration environment · synthetic data",
      photoAlt:
        "Modern residential towers in Conakry — light façades, glass balconies and tropical gardens",
      photoCredit:
        "Contemporary housing visual · Kipé / Conakry (Plaza Center style)",
    },
    modules: {
      eyebrow: "Available solutions",
      title: "Modules actually deployed in this demo",
      lead: "Only capabilities present in this instance are listed. No fictional features.",
      access: "Open",
      items: [
        {
          title: "Citizen journey",
          body: "Registration, application, documents, simulation and tracking.",
          href: "/inscription",
        },
        {
          title: "Case instruction",
          body: "Queue, versioned eligibility, documents and complaints.",
          href: "/connexion",
        },
        {
          title: "Finance & guarantees",
          body: "Portfolio, Decimal GNF schedules, guarantees and simulations.",
          href: "/connexion",
        },
        {
          title: "Partner bank",
          body: "Dedicated space for institutional follow-up of banking files.",
          href: "/connexion",
        },
        {
          title: "Executive BI",
          body: "Read-only cockpit — pipeline, risk and portfolio views.",
          href: "/connexion",
        },
        {
          title: "Land & property",
          body: "Registry, Guinea SVG map, housing units and HITL attributions.",
          href: "/connexion",
        },
      ],
    },
    journey: {
      eyebrow: "Financing journey",
      title: "From application to attribution",
      lead: "A controlled, auditable, multi-space business flow.",
      steps: [
        { title: "Apply", body: "Citizens create a file and upload supporting documents." },
        { title: "Instruct", body: "Agents verify eligibility and complete the file." },
        { title: "Finance", body: "Structuring, guarantees and schedules in GNF." },
        { title: "Decide", body: "Executive / bank oversight on demonstration data." },
        { title: "Portfolio", body: "Housing units and attributions under human control." },
      ],
    },
    audiences: {
      eyebrow: "Actors",
      title: "Built for the housing ecosystem",
      lead: "Each space enforces distinct authorisations and multi-organisation isolation.",
      items: [
        { title: "Citizens", body: "Self-service access to the application file." },
        { title: "Administrations", body: "Instruction, control and decision-making." },
        { title: "Financial institutions", body: "Portfolio visibility and coordination." },
        { title: "Developers & land", body: "Programmes, lots, parcels and property." },
      ],
    },
    trust: {
      eyebrow: "Assurance",
      title: "Evidence, not marketing claims",
      items: [
        {
          title: "Synthetic data",
          body: "No real personal data in this staging environment.",
        },
        {
          title: "Multi-tenant & RLS",
          body: "Organisation isolation proven in CI under the app role.",
        },
        {
          title: "Decimal GNF",
          body: "Financial amounts use Decimal — no business floats.",
        },
        {
          title: "No claimed affiliation",
          body: "No institutional partnership is claimed without a contract.",
        },
      ],
    },
    dsig: {
      eyebrow: "Publisher",
      title: "Designed and built by DSIG Consulting",
      body: "DataSphere Innovation Guinea — digital consulting and engineering: data, AI, SaaS architecture, cybersecurity, finance and performance.",
      link: "Visit dsig-consulting.com",
      principles: [
        "Accessibility and Guinean context",
        "Security and data protection",
        "Interoperability and reversibility",
        "Skills transfer",
      ],
    },
    contact: {
      eyebrow: "Institutional contact",
      title: "Write to DSIG Consulting",
      lead: "For staff augmentation, fixed-price delivery or HabitaLink scoping. Do not send sensitive data.",
      name: "Name",
      org: "Organisation",
      email: "Work email",
      message: "Message",
      submit: "Prepare email",
      note: "The form opens your mail client to contact@dsig-consulting.com — no public server submit.",
      emailLabel: "contact@dsig-consulting.com",
      location: "Conakry, Guinea · France",
    },
    faq: {
      eyebrow: "FAQ",
      title: "Frequently asked questions",
      items: [
        {
          q: "Is a public demo available?",
          a: "No. HabitaLink 360 is shown in a controlled private demonstration only.",
        },
        {
          q: "Are displayed figures real?",
          a: "No. Datasets are synthetic and intended for functional staging.",
        },
        {
          q: "Is HabitaLink partnered with a named public body?",
          a: "No affiliation is claimed until it is contractual.",
        },
        {
          q: "Who publishes the platform?",
          a: "DSIG Consulting — DataSphere Innovation Guinea.",
        },
        {
          q: "Which spaces are available?",
          a: "Citizen, instructor, finance, bank, executive, developer, land, property and admin — depending on the demo account.",
        },
      ],
    },
    footer: {
      product: "HabitaLink 360",
      editor: "DSIG Consulting",
      rights: "Private demonstration · all rights reserved",
      privacy: "Synthetic data only",
      legal: "No regulatory certification claimed",
    },
  },
} as const;

export type Messages = (typeof messages)[Locale];
