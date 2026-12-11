export type Locale = "fr" | "en";

export const messages = {
  fr: {
    nav: {
      solutions: "Solutions",
      parcours: "Parcours",
      acteurs: "Acteurs",
      presence: "Présence",
      dsig: "Société",
      contact: "Contact",
      faq: "FAQ",
      login: "Connexion",
      register: "Ouvrir un compte",
      menu: "Menu",
    },
    hero: {
      eyebrow: "DSIG Consulting · Société internationale",
      brand: "HabitaLink",
      brandSuffix: "360",
      title: "Le logement accessible. Le financement maîtrisé.",
      lead:
        "Plateforme institutionnelle internationale pour le cycle de vie du financement du logement — de la demande citoyenne au patrimoine, déployable marché par marché.",
      ctaCitizen: "Portail citoyen",
      ctaInstitution: "Espace institutionnel",
      note: "Environnement de démonstration privée · données synthétiques",
      photoAlt:
        "Tours résidentielles modernes — façades claires, balcons vitrés et jardins tropicaux",
      photoCredit:
        "Visuel habitat contemporain · marché Afrique de l’Ouest (style Plaza Center)",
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
          body: "Portefeuille, échéanciers Decimal (démo GNF), garanties et simulations.",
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
          body: "Registre, cartographie, logements et attributions sous contrôle humain.",
          href: "/connexion",
        },
      ],
    },
    journey: {
      eyebrow: "Parcours de financement",
      title: "De la demande à l’attribution",
      lead: "Un enchaînement métier contrôlé, auditable et multi-espace — adaptable aux cadres locaux.",
      steps: [
        { title: "Demande", body: "Le citoyen crée son dossier et dépose ses pièces." },
        { title: "Instruction", body: "L’agent vérifie l’éligibilité et complète le dossier." },
        { title: "Financement", body: "Structuration, garanties et échéanciers en Decimal." },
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
    presence: {
      eyebrow: "Empreinte",
      title: "Une société internationale, des déploiements locaux",
      lead:
        "HabitaLink 360 est édité pour des mandats institutionnels multi-pays. La démonstration actuelle illustre un premier marché d’Afrique de l’Ouest, sans exclusivité territoriale.",
      items: [
        {
          title: "Afrique de l’Ouest",
          body: "Marché pilote et données de démo ancrées en contexte guinéen (GNF, cadres locaux).",
        },
        {
          title: "Europe",
          body: "Gouvernance produit, ingénierie et relation institutionnelle depuis la France.",
        },
        {
          title: "Standards mondiaux",
          body: "SaaS multi-tenant, auditabilité, Exactitude Decimal, interopérabilité et réversibilité.",
        },
        {
          title: "Expansion maîtrisée",
          body: "Nouveaux marchés uniquement sur cadrage contractuel — aucune affiliation inventée.",
        },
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
          title: "Exactitude Decimal",
          body: "Montants traités en Decimal — pas de flottants métier (devise de démo : GNF).",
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
      body: "Société internationale de conseil et d’ingénierie numérique — data, IA, architecture SaaS, cybersécurité, finance et performance. HabitaLink 360 est son produit PropTech institutionnel.",
      link: "Visiter dsig-consulting.com",
      principles: [
        "Standards internationaux, contextes locaux",
        "Sécurité et protection des données",
        "Interopérabilité et réversibilité",
        "Transfert de compétences",
      ],
    },
    contact: {
      eyebrow: "Contact institutionnel",
      title: "Écrire à DSIG Consulting",
      lead: "Pour une mission internationale, un déploiement marché ou un cadrage HabitaLink. Ne transmettez pas de données sensibles.",
      name: "Nom",
      org: "Organisation",
      email: "E-mail professionnel",
      message: "Message",
      submit: "Préparer l’e-mail",
      note: "Le formulaire ouvre votre client mail vers contact@dsig-consulting.com — aucun envoi serveur public.",
      emailLabel: "contact@dsig-consulting.com",
      location: "Conakry · Paris · Missions internationales",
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
          q: "HabitaLink est-il limité à un seul pays ?",
          a: "Non. La plateforme est conçue pour des déploiements multi-marchés. La démo actuelle illustre un premier marché d’Afrique de l’Ouest.",
        },
        {
          q: "HabitaLink est-il partenaire d’un organisme public nommé ?",
          a: "Aucune affiliation n’est revendiquée tant qu’elle n’est pas contractualisée.",
        },
        {
          q: "Qui édite la plateforme ?",
          a: "DSIG Consulting — société internationale de conseil et d’ingénierie numérique.",
        },
        {
          q: "Quels espaces sont disponibles ?",
          a: "Citoyen, instructeur, finance, banque, direction, promoteur, foncier, patrimoine et admin — selon le compte de démo.",
        },
      ],
    },
    footer: {
      product: "HabitaLink 360",
      editor: "DSIG Consulting · Société internationale",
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
      presence: "Presence",
      dsig: "Company",
      contact: "Contact",
      faq: "FAQ",
      login: "Sign in",
      register: "Create account",
      menu: "Menu",
    },
    hero: {
      eyebrow: "DSIG Consulting · International firm",
      brand: "HabitaLink",
      brandSuffix: "360",
      title: "Accessible housing. Controlled financing.",
      lead:
        "International institutional platform for the housing-finance lifecycle — from citizen application to property portfolio, deployable market by market.",
      ctaCitizen: "Citizen portal",
      ctaInstitution: "Institutional space",
      note: "Private demonstration environment · synthetic data",
      photoAlt:
        "Modern residential towers — light façades, glass balconies and tropical gardens",
      photoCredit:
        "Contemporary housing visual · West Africa market (Plaza Center style)",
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
          body: "Portfolio, Decimal schedules (GNF demo), guarantees and simulations.",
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
          body: "Registry, mapping, housing units and human-controlled attributions.",
          href: "/connexion",
        },
      ],
    },
    journey: {
      eyebrow: "Financing journey",
      title: "From application to attribution",
      lead: "A controlled, auditable, multi-space business flow — adaptable to local frameworks.",
      steps: [
        { title: "Apply", body: "Citizens create a file and upload supporting documents." },
        { title: "Instruct", body: "Agents verify eligibility and complete the file." },
        { title: "Finance", body: "Structuring, guarantees and Decimal schedules." },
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
    presence: {
      eyebrow: "Footprint",
      title: "An international firm, local deployments",
      lead:
        "HabitaLink 360 is built for multi-country institutional mandates. This demonstration illustrates a first West African market, without territorial exclusivity.",
      items: [
        {
          title: "West Africa",
          body: "Pilot market and demo data grounded in a Guinean context (GNF, local frameworks).",
        },
        {
          title: "Europe",
          body: "Product governance, engineering and institutional relations from France.",
        },
        {
          title: "Global standards",
          body: "Multi-tenant SaaS, auditability, Decimal accuracy, interoperability and reversibility.",
        },
        {
          title: "Controlled expansion",
          body: "New markets only under contractual scoping — no invented affiliations.",
        },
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
          title: "Decimal accuracy",
          body: "Amounts use Decimal — no business floats (demo currency: GNF).",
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
      body: "International digital consulting and engineering firm — data, AI, SaaS architecture, cybersecurity, finance and performance. HabitaLink 360 is its institutional PropTech product.",
      link: "Visit dsig-consulting.com",
      principles: [
        "International standards, local contexts",
        "Security and data protection",
        "Interoperability and reversibility",
        "Skills transfer",
      ],
    },
    contact: {
      eyebrow: "Institutional contact",
      title: "Write to DSIG Consulting",
      lead: "For an international engagement, a market rollout or HabitaLink scoping. Do not send sensitive data.",
      name: "Name",
      org: "Organisation",
      email: "Work email",
      message: "Message",
      submit: "Prepare email",
      note: "The form opens your mail client to contact@dsig-consulting.com — no public server submit.",
      emailLabel: "contact@dsig-consulting.com",
      location: "Conakry · Paris · International assignments",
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
          q: "Is HabitaLink limited to one country?",
          a: "No. The platform is designed for multi-market deployments. This demo illustrates a first West African market.",
        },
        {
          q: "Is HabitaLink partnered with a named public body?",
          a: "No affiliation is claimed until it is contractual.",
        },
        {
          q: "Who publishes the platform?",
          a: "DSIG Consulting — an international digital consulting and engineering firm.",
        },
        {
          q: "Which spaces are available?",
          a: "Citizen, instructor, finance, bank, executive, developer, land, property and admin — depending on the demo account.",
        },
      ],
    },
    footer: {
      product: "HabitaLink 360",
      editor: "DSIG Consulting · International firm",
      rights: "Private demonstration · all rights reserved",
      privacy: "Synthetic data only",
      legal: "No regulatory certification claimed",
    },
  },
} as const;

export type Messages = (typeof messages)[Locale];
