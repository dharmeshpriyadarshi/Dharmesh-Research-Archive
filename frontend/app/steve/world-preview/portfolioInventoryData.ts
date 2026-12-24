import type { ChestId } from "./chestRegistry";

// Curated public research catalog. Review statuses as projects evolve.
// This is a local snapshot, not a live synchronization with the archive database.
export type InventoryMotif = "book" | "map" | "gem" | "scroll" | "tool" | "star";
export type PortfolioItem = Readonly<{
  id: string;
  title: string;
  status: string;
  motif: InventoryMotif;
  summary: string;
  overview: string;
  sections: readonly Readonly<{heading: string; paragraphs: readonly string[]}>[];
  tags: readonly string[];
  links: readonly Readonly<{label: string; url: string}>[];
}>;

export const PORTFOLIO_ITEMS: Readonly<Record<ChestId, readonly PortfolioItem[]>> = {
  "academic-projects": [
    {
      "id": "ecosimulate",
      "title": "ECOSIMULATE",
      "status": "Completed project · IEEE paper published (2025)",
      "motif": "map",
      "summary": "Environmental pollution mitigation and simulation research presented at IEEE ICSCSA 2025.",
      "overview": "A research investigation into environmental monitoring and hypothetical pollution-mitigation interventions using a simulation framework. The project provides the research foundation for the later ECOSIMULATE Reconstruction and the Veridian research direction.",
      "sections": [
        {
          "heading": "Research problem",
          "paragraphs": [
            "Explore how environmental observations and configurable intervention scenarios can be represented in a computational pollution-mitigation framework."
          ]
        },
        {
          "heading": "Approach",
          "paragraphs": [
            "The original paper describes a custom pollution-index formulation and a grid-based simulation viewpoint. The interactive 2026 reconstruction is distinct software and should not be mistaken for the published implementation."
          ]
        },
        {
          "heading": "Research record",
          "paragraphs": [
            "Published at IEEE ICSCSA 2025. DOI: 10.1109/ICSCSA66339.2025.11170787. The simulations are hypothetical, not evidence of real-world intervention effectiveness."
          ]
        }
      ],
      "tags": [
        "Environmental modelling",
        "Simulation",
        "Research"
      ],
      "links": [
        {
          "label": "Published paper",
          "url": "https://doi.org/10.1109/ICSCSA66339.2025.11170787"
        },
        {
          "label": "Related reconstruction",
          "url": "https://github.com/dharmeshpriyadarshi/EcoSimulate-Reconstruction"
        }
      ]
    },
    {
      "id": "veridian",
      "title": "Veridian",
      "status": "Completed research project · manuscript in progress",
      "motif": "gem",
      "summary": "Machine-learning research on six-city Air Quality Index forecasting with leakage-safe evaluation.",
      "overview": "Veridian studies multi-city AQI forecasting in India using conventional machine-learning models and heterogeneous ensemble/stacking methods. The research examines whether greater model complexity improves held-out prediction quality.",
      "sections": [
        {
          "heading": "Research question",
          "paragraphs": [
            "Can heterogeneous stacking improve robust AQI forecasts across multiple Indian cities without information leakage?"
          ]
        },
        {
          "heading": "Modelling and evaluation",
          "paragraphs": [
            "Experiments consider multiple estimators and leakage-aware evaluation. The recorded held-out XGBoost RMSE was 28.10; it outperformed the stacking ensembles evaluated in that study."
          ]
        },
        {
          "heading": "Publication status",
          "paragraphs": [
            "The manuscript is in preparation. Do not describe Veridian as accepted or published, or suggest that stacking was the top-performing result."
          ]
        }
      ],
      "tags": [
        "AQI",
        "XGBoost",
        "Time series",
        "Evaluation"
      ],
      "links": [
        {
          "label": "Manuscript record",
          "url": "https://dharmesh-research-archive.vercel.app/publications/veridian-aqi-research-manuscript"
        }
      ]
    },
    {
      "id": "dialectalign",
      "title": "DialectAlign",
      "status": "In progress · research engineering",
      "motif": "scroll",
      "summary": "Cross-lingual NLP pipelines for low-resource civic grievance understanding and triage.",
      "overview": "DialectAlign explores civic complaint understanding across Bhojpuri, Maithili, Hindi and English, with particular attention to data provenance, dialect-aware alignment, and responsible processing of multilingual corpora.",
      "sections": [
        {
          "heading": "Motivation",
          "paragraphs": [
            "Regional dialects and sparse labelled data make reliable multilingual civic-language processing difficult. The project investigates cross-lingual classification and routing."
          ]
        },
        {
          "heading": "Current engineering",
          "paragraphs": [
            "Source ingestion, orchestration and data-transformation work has been developed alongside corpus metadata review, tests and provenance documentation. Data collection and privacy auditing are ongoing engineering activities."
          ]
        },
        {
          "heading": "Scientific caution",
          "paragraphs": [
            "A collected corpus does not itself demonstrate model accuracy. Evaluation, leakage prevention, manual review of potential identifiers and defensible baselines remain necessary."
          ]
        }
      ],
      "tags": [
        "NLP",
        "Low-resource languages",
        "Python",
        "Data provenance"
      ],
      "links": [
        {
          "label": "GitHub repository",
          "url": "https://github.com/dharmeshpriyadarshi/DialectAlign"
        }
      ]
    },
    {
      "id": "studying-redhead",
      "title": "Studying Redhead",
      "status": "In progress · planetary research pipeline",
      "motif": "map",
      "summary": "Research-first Mars orbital-data processing, with anomaly detection and 3D terrain exploration planned.",
      "overview": "Studying Redhead is a planetary-science engineering investigation using public NASA observations. Its long-term ambition is to connect scientifically validated anomalies with a polished interactive Martian terrain explorer.",
      "sections": [
        {
          "heading": "Observations and data",
          "paragraphs": [
            "The early pipeline focuses on MOLA topography and CTX imagery, with instrument provenance, coordinate systems, projection, tiling and exploratory spatial analysis."
          ]
        },
        {
          "heading": "Research sequence",
          "paragraphs": [
            "Audit authentic data first, develop statistical and classical baselines, evaluate with geographical separation and uncertainty checks, and only then consider VAE-based anomaly detection."
          ]
        },
        {
          "heading": "Implementation boundary",
          "paragraphs": [
            "Core Python geospatial infrastructure is underway. A VAE, FastAPI application and React/WebGL 3D front end are targets, not completed or validated components."
          ]
        }
      ],
      "tags": [
        "NASA PDS",
        "Rasterio",
        "GeoPandas",
        "Spatial modelling"
      ],
      "links": [
        {
          "label": "GitHub repository",
          "url": "https://github.com/dharmeshpriyadarshi/Studying-Redhead"
        }
      ]
    },
    {
      "id": "koshi-reach",
      "title": "KoshiReach",
      "status": "Planned academic project · not implemented",
      "motif": "map",
      "summary": "Flood-induced rural healthcare accessibility and emergency resource optimisation.",
      "overview": "KoshiReach proposes to study how flooding disrupts rural road-network connectivity and access to essential healthcare in Bihar, and how limited emergency resources could be allocated more equitably.",
      "sections": [
        {
          "heading": "Research question",
          "paragraphs": [
            "How do simulated or observed flood-induced disruptions change travel accessibility and isolate populations, and which limited resource placements restore coverage most fairly?"
          ]
        },
        {
          "heading": "Candidate methods",
          "paragraphs": [
            "Audit flood extents, OSM/road networks, facility locations and population layers; compare shortest-path accessibility before and after disruptions; evaluate maximum-coverage/facility-location optimisation against heuristics."
          ]
        },
        {
          "heading": "Status and guardrails",
          "paragraphs": [
            "Planned only. No dataset acquisition, validated modelling or deployed resource-allocation system is claimed. Simulated road failures must remain distinct from verified real-world closure data."
          ]
        }
      ],
      "tags": [
        "Floods",
        "Network science",
        "Optimisation"
      ],
      "links": []
    },
    {
      "id": "aerocausal",
      "title": "AeroCausal",
      "status": "Planned academic project · not implemented",
      "motif": "star",
      "summary": "Wind-aware causal attribution of agricultural biomass burning to PM2.5.",
      "overview": "AeroCausal proposes to evaluate how upwind fire activity relates to downstream particulate pollution under explicit causal identification assumptions.",
      "sections": [
        {
          "heading": "Research question",
          "paragraphs": [
            "Under defensible assumptions, how much observed downstream PM2.5 variation can be attributed to wind-aligned upstream biomass-burning activity?"
          ]
        },
        {
          "heading": "Candidate evidence and methods",
          "paragraphs": [
            "Potential sources include NASA FIRMS active-fire observations, CPCB monitoring and ERA5 winds. Proposed analyses include time-alignment, wind-aware exposure, fixed effects, lagged models, sensitivity tests and negative controls."
          ]
        },
        {
          "heading": "Status and caveats",
          "paragraphs": [
            "Planned only. FIRMS detections do not automatically prove agricultural burning, and causal attribution requires confounding and exposure-bias analysis."
          ]
        }
      ],
      "tags": [
        "PM2.5",
        "Causal inference",
        "Atmospheric data"
      ],
      "links": []
    },
    {
      "id": "aquasentinel",
      "title": "AquaSentinel",
      "status": "Planned academic project · not implemented",
      "motif": "gem",
      "summary": "Uncertainty-aware groundwater contamination risk and adaptive sampling.",
      "overview": "AquaSentinel proposes probabilistic groundwater contamination mapping and the identification of sampling sites that could reduce predictive uncertainty.",
      "sections": [
        {
          "heading": "Research question",
          "paragraphs": [
            "Can spatial probability models estimate contaminant risk with calibrated uncertainty, and can adaptive sampling meaningfully improve environmental knowledge?"
          ]
        },
        {
          "heading": "Proposed design",
          "paragraphs": [
            "Start with a Bihar study area and one defensible contaminant—potentially arsenic if data support it. Audit CGWB and other public groundwater records, compare interpolation and Kriging/GP baselines, and assess geographically separated validation."
          ]
        },
        {
          "heading": "Status",
          "paragraphs": [
            "A proposed study, not implemented. Contaminant selection, data sufficiency, model quality and experimental design remain to be validated."
          ]
        }
      ],
      "tags": [
        "Groundwater",
        "Spatial statistics",
        "Uncertainty"
      ],
      "links": []
    }
  ],
  "personal-projects": [
    {
      "id": "1380",
      "title": "138:0",
      "status": "Privately deployed · v1.0.0 (December 2026)",
      "motif": "book",
      "summary": "Private full-stack PWA for conversations, personal journals and collaborative planning.",
      "overview": "138:0 is an independently developed, restricted-membership web application. Its architecture combines React and TypeScript with Supabase authentication, PostgreSQL row-level security, private media storage and realtime interactions. Its source repository and deployment are intentionally private.",
      "sections": [
        {
          "heading": "Communication and planning",
          "paragraphs": [
            "Persistent conversations, personal journals, shared writing, calendar events, daily plans and historical progress are organized within one installable application."
          ]
        },
        {
          "heading": "Authorization and collaboration",
          "paragraphs": [
            "Database-enforced membership and ownership rules protect private and shared data. Revision checks, transactions and idempotent acknowledgments help manage conflicting updates and retries."
          ]
        },
        {
          "heading": "Verified initial release",
          "paragraphs": [
            "The December 2026 v1.0.0 release recorded 407 passing regression tests, 10/10 reported live-production acceptance checks and 8/8 installed-app checks.",
            "Two encrypted backup baselines were integrity-verified. Full isolated restoration and automated cloud-backup scheduling were not completed features of that release."
          ]
        },
        {
          "heading": "Access",
          "paragraphs": [
            "The application and source repository are private. The public engineering case study describes implementation decisions without exposing personal content or live access."
          ]
        }
      ],
      "tags": [
        "React",
        "TypeScript",
        "Supabase",
        "PostgreSQL",
        "PWA"
      ],
      "links": [
        {
          "label": "Read public engineering case study",
          "url": "/projects/1380"
        }
      ]
    },
    {
      "id": "ontopofspotify",
      "title": "OnTopOfSpotify",
      "status": "In progress · backend engineering",
      "motif": "tool",
      "summary": "Headless CMS and service architecture extending the Spotify API with OAuth 2.0.",
      "overview": "OnTopOfSpotify is an independent backend engineering project centred on integrating Spotify APIs with a structured data layer and authentication flows.",
      "sections": [
        {
          "heading": "Application concept",
          "paragraphs": [
            "Expose and organise Spotify-related data through a headless service while practising API integration, relational mapping and backend architecture."
          ]
        },
        {
          "heading": "Engineering stack",
          "paragraphs": [
            "FastAPI, PostgreSQL, OAuth 2.0, database design and migration workflows appear in the repository."
          ]
        },
        {
          "heading": "Current status",
          "paragraphs": [
            "The repository is active technical work; do not assume production deployment, full Spotify platform functionality or final feature completeness without verification."
          ]
        }
      ],
      "tags": [
        "FastAPI",
        "PostgreSQL",
        "OAuth 2.0"
      ],
      "links": [
        {
          "label": "GitHub repository",
          "url": "https://github.com/dharmeshpriyadarshi/OnTopOfSpotify"
        }
      ]
    },
    {
      "id": "brackets",
      "title": "Brackets",
      "status": "On hold · mobile app prototype",
      "motif": "tool",
      "summary": "React Native / Expo mobile app prototype for creating and sharing brackets.",
      "overview": "Brackets is an independently developed mobile application prototype. The documented work covers user authentication, bracket creation, visibility settings, a feed, spaces and creator-follow interactions. It is not represented as a completed production app.",
      "sections": [
        {
          "heading": "Purpose",
          "paragraphs": [
            "Create and explore user-authored brackets through a mobile-first interface, including public and private visibility choices."
          ]
        },
        {
          "heading": "Implemented prototype",
          "paragraphs": [
            "Development records describe authentication, bracket creation, a feed, horizontal spaces and creator following. Some finer interactions, including bracket-specific following, were not verified as completed."
          ]
        },
        {
          "heading": "Engineering",
          "paragraphs": [
            "React Native, Expo / Expo Router, TypeScript, Supabase, PostgreSQL, row-level security and utility-class styling."
          ]
        },
        {
          "heading": "Current status",
          "paragraphs": [
            "Currently on hold. Production readiness, app-store publication and all proposed features have not been confirmed."
          ]
        }
      ],
      "tags": [
        "React Native",
        "Expo",
        "TypeScript",
        "Supabase"
      ],
      "links": []
    },
    {
      "id": "digital-twin",
      "title": "Digital Twin",
      "status": "Planned · not implemented",
      "motif": "gem",
      "summary": "Proposed personal knowledge-graph and retrieval-augmented personalization system.",
      "overview": "Digital Twin is a planned software concept focused on structured personal knowledge and retrieval-assisted interaction. No deployed application, validated model or implemented repository is claimed.",
      "sections": [
        {
          "heading": "Concept",
          "paragraphs": [
            "Represent selected knowledge and relationships in a graph-backed system, with retrieval supporting contextual responses."
          ]
        },
        {
          "heading": "Proposed architecture",
          "paragraphs": [
            "Candidate components include a graph database such as Neo4j, FastAPI/Pydantic services, background tasks and a retrieval pipeline using embeddings and a vector store. These are proposals, not demonstrated deliverables."
          ]
        },
        {
          "heading": "Current status",
          "paragraphs": [
            "Planning stage. Architecture, privacy boundaries, dataset sources and evaluation have not yet been validated."
          ]
        }
      ],
      "tags": [
        "Planned",
        "Knowledge graph",
        "RAG",
        "Backend"
      ],
      "links": []
    }
  ],
  "publications": [
    {
      "id": "ecosimulate-paper",
      "title": "ECOSIMULATE — IEEE Paper",
      "status": "Published · IEEE ICSCSA 2025",
      "motif": "scroll",
      "summary": "Pollution Mitigation and Simulation using AI-Driven Environmental Modeling.",
      "overview": "The original research publication documenting the ECOSIMULATE environmental simulation investigation. This is the published academic record, distinct from the research project listing and later 2026 software reconstruction.",
      "sections": [
        {
          "heading": "Publication",
          "paragraphs": [
            "Presented at the 2025 5th International Conference on Soft Computing for Security Applications (ICSCSA), published through IEEE."
          ]
        },
        {
          "heading": "Topic",
          "paragraphs": [
            "Environmental monitoring, a pollution-index formulation and hypothetical pollution-mitigation simulation."
          ]
        },
        {
          "heading": "Citation",
          "paragraphs": [
            "DOI: 10.1109/ICSCSA66339.2025.11170787. Follow the DOI for authoritative bibliographic information."
          ]
        }
      ],
      "tags": [
        "IEEE",
        "2025",
        "Environmental modelling"
      ],
      "links": [
        {
          "label": "Read publication",
          "url": "https://doi.org/10.1109/ICSCSA66339.2025.11170787"
        }
      ]
    },
    {
      "id": "veridian-manuscript",
      "title": "Veridian Manuscript",
      "status": "In progress · manuscript not published",
      "motif": "book",
      "summary": "Leakage-Safe Heterogeneous Stacking for Multi-City AQI Forecasting.",
      "overview": "A research manuscript being prepared from Veridian's forecasting experiments. This entry must not be mistaken for a peer-reviewed publication or an accepted conference paper.",
      "sections": [
        {
          "heading": "Scope",
          "paragraphs": [
            "Six-city Indian Air Quality Index forecasting with leakage-aware machine-learning assessment and heterogeneous ensemble comparisons."
          ]
        },
        {
          "heading": "Reported evaluation",
          "paragraphs": [
            "In the recorded held-out experiment, XGBoost achieved RMSE 28.10 and performed better than the evaluated stacking ensembles."
          ]
        },
        {
          "heading": "Publication status",
          "paragraphs": [
            "Manuscript in preparation. No journal or conference acceptance is claimed."
          ]
        }
      ],
      "tags": [
        "Manuscript",
        "AQI",
        "Machine learning"
      ],
      "links": [
        {
          "label": "Research archive manuscript page",
          "url": "https://dharmesh-research-archive.vercel.app/publications/veridian-aqi-research-manuscript"
        }
      ]
    }
  ],
  "technical-skills": [
    {
      "id": "python-data",
      "title": "Python & Data",
      "status": "Used in research; continued learning",
      "motif": "tool",
      "summary": "Python scientific workflows, data transformation and geospatial processing.",
      "overview": "Experience with Python engineering in research repositories and data pipelines, alongside ongoing development of broader data-science fundamentals.",
      "sections": [
        {
          "heading": "Documented use",
          "paragraphs": [
            "Data handling and scientific-computing tools appear in DialectAlign, Studying Redhead and the research backend."
          ]
        },
        {
          "heading": "Tools",
          "paragraphs": [
            "Python, NumPy, Pandas, GeoPandas, Rasterio, SciPy and related data-processing utilities, depending on project context."
          ]
        },
        {
          "heading": "Scope",
          "paragraphs": [
            "This entry describes use and ongoing learning, not professional employment or mastery of every library."
          ]
        }
      ],
      "tags": [
        "Python",
        "Data processing",
        "Scientific computing"
      ],
      "links": [
        {
          "label": "Relevant repository",
          "url": "https://github.com/dharmeshpriyadarshi/Studying-Redhead"
        }
      ]
    },
    {
      "id": "java-oop",
      "title": "Java & Object-Oriented Programming",
      "status": "Learning / strengthening fundamentals",
      "motif": "book",
      "summary": "Java is the primary near-term language for software and backend interview preparation.",
      "overview": "An active learning stream focused on core Java, object-oriented thinking and progressively stronger backend engineering foundations.",
      "sections": [
        {
          "heading": "Learning emphasis",
          "paragraphs": [
            "Classes and objects, encapsulation, inheritance, interfaces, exceptions, collections and implementation practice."
          ]
        },
        {
          "heading": "Current boundary",
          "paragraphs": [
            "Java learning is ongoing; do not claim professional Java employment or a completed Java production backend from this entry."
          ]
        }
      ],
      "tags": [
        "Java",
        "OOP",
        "Learning"
      ],
      "links": []
    },
    {
      "id": "ml-nlp",
      "title": "Machine Learning & NLP",
      "status": "Research use; active study",
      "motif": "gem",
      "summary": "Model evaluation, forecasting and cross-lingual NLP research methodologies.",
      "overview": "Machine-learning experience comes principally from environmental forecasting and ongoing NLP engineering, with additional DS/ML study in progress.",
      "sections": [
        {
          "heading": "Research evidence",
          "paragraphs": [
            "Veridian tests XGBoost and heterogeneous stacking under leakage-aware evaluation; DialectAlign addresses low-resource cross-lingual data challenges."
          ]
        },
        {
          "heading": "Methods and tooling",
          "paragraphs": [
            "Supervised-learning concepts, model assessment, scikit-learn, XGBoost, NLP preparation and experiment documentation."
          ]
        },
        {
          "heading": "Limitations",
          "paragraphs": [
            "Do not equate research ambitions—such as an untrained Mars VAE—with implemented validated models."
          ]
        }
      ],
      "tags": [
        "Machine learning",
        "XGBoost",
        "NLP"
      ],
      "links": [
        {
          "label": "Research manuscript",
          "url": "https://dharmesh-research-archive.vercel.app/publications/veridian-aqi-research-manuscript"
        }
      ]
    },
    {
      "id": "backend-databases",
      "title": "Backend & Databases",
      "status": "Used in personal projects",
      "motif": "tool",
      "summary": "FastAPI services, relational modelling, migrations and OAuth integration.",
      "overview": "Backend experience is demonstrated through the Research Archive and OnTopOfSpotify codebases; learning and improvement continue.",
      "sections": [
        {
          "heading": "Server-side stack",
          "paragraphs": [
            "FastAPI, PostgreSQL, SQLAlchemy, Alembic, APIs and OAuth 2.0 integration."
          ]
        },
        {
          "heading": "Engineering concepts",
          "paragraphs": [
            "Data modelling, service boundaries, schema migration and authentication concerns."
          ]
        },
        {
          "heading": "Scope",
          "paragraphs": [
            "Project experience rather than a claim of verified commercial production employment."
          ]
        }
      ],
      "tags": [
        "FastAPI",
        "SQL",
        "PostgreSQL",
        "OAuth"
      ],
      "links": [
        {
          "label": "Backend example",
          "url": "https://github.com/dharmeshpriyadarshi/OnTopOfSpotify"
        }
      ]
    },
    {
      "id": "frontend-3d",
      "title": "Frontend & 3D Web",
      "status": "Used in active web projects",
      "motif": "star",
      "summary": "React, TypeScript, Next.js and interactive Three.js-based portfolio experiences.",
      "overview": "The Research Archive and Soulwitch's World show frontend engineering, custom Three.js scene work, animation and camera input, while ECOSIMULATE Reconstruction demonstrates data-oriented web interfaces.",
      "sections": [
        {
          "heading": "Frontend",
          "paragraphs": [
            "React, TypeScript, Next.js, HTML/CSS and component-based application structure."
          ]
        },
        {
          "heading": "3D work",
          "paragraphs": [
            "Three.js, React Three Fiber, WebGL model integration, player movement, pointer-lock camera controls and scene interaction."
          ]
        },
        {
          "heading": "Interface engineering",
          "paragraphs": [
            "Responsive layouts, research visualisation, accessible controls and browser testing as ongoing priorities."
          ]
        }
      ],
      "tags": [
        "React",
        "TypeScript",
        "Three.js",
        "R3F"
      ],
      "links": [
        {
          "label": "Research Archive code",
          "url": "https://github.com/dharmeshpriyadarshi/Dharmesh-Research-Archive"
        }
      ]
    },
    {
      "id": "git-testing",
      "title": "Version Control, Testing & Deployment",
      "status": "Used in development",
      "motif": "tool",
      "summary": "Incremental Git workflows, automated tests and deployment practices.",
      "overview": "Development work is organised through meaningful Git commits, branch isolation, build and test checks, and deployment workflows.",
      "sections": [
        {
          "heading": "Practices",
          "paragraphs": [
            "Git and GitHub, repeatable checks, linting, Python and frontend tests, and production builds."
          ]
        },
        {
          "heading": "Delivery",
          "paragraphs": [
            "Vercel deployment for public-facing portfolio projects; repository-based development and verification."
          ]
        },
        {
          "heading": "Scope",
          "paragraphs": [
            "Specific CI/CD features vary by project and should be described only where implemented."
          ]
        }
      ],
      "tags": [
        "Git",
        "GitHub",
        "Testing",
        "Vercel"
      ],
      "links": [
        {
          "label": "Archive repository",
          "url": "https://github.com/dharmeshpriyadarshi/Dharmesh-Research-Archive"
        }
      ]
    }
  ],
  "ideas-and-proposals": [
    {
      "id": "blamegame",
      "title": "BlameGame",
      "status": "Idea / proposal · scope not documented",
      "motif": "scroll",
      "summary": "A personal project idea reserved for future specification.",
      "overview": "BlameGame is listed here as an idea, not a completed or active project. Its goals, user experience, technology choices and implementation status have not been established in the public portfolio record.",
      "sections": [
        {
          "heading": "Status",
          "paragraphs": [
            "Concept only. No implementation, published results or deployed website is claimed."
          ]
        },
        {
          "heading": "Next specification",
          "paragraphs": [
            "Define the intended purpose, core interactions, technical scope and public presentation before expanding this record."
          ]
        }
      ],
      "tags": [
        "Idea",
        "To be specified"
      ],
      "links": []
    }
  ]
};
