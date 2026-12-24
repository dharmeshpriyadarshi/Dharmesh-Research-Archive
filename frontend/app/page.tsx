import Link from "next/link";
import { connection } from "next/server";
import ProjectCarousel from "./components/ProjectCarousel";

import VoxelCard from "./components/VoxelCard";
import ResearchPaperCard from "./components/ResearchPaperCard";
import IdeasAndProposals from "./components/IdeasAndProposals";
import type { ResearchPaper } from "./types/publication";

interface TechComponent {
  id: number;
  category: string;
  name: string;
  version?: string;
}

interface ProjectMetric {
  id: number;
  metric_type: string;
  metric_data: Record<string, unknown>;
}

interface Project {
  id: string;
  title: string;
  slug: string;
  abstract: string;
  repository_url?: string;
  status: string;
  components: TechComponent[];
  metrics: ProjectMetric[];
}


async function getProjects(): Promise<Project[]> {
  const apiUrl =
    process.env.BACKEND_API_URL || "http://127.0.0.1:8000";

  const response = await fetch(`${apiUrl}/api/projects/`, {
    next: { revalidate: 300 },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch projects: ${response.status}`);
  }

  return response.json();
}

async function getResearchPapers(): Promise<ResearchPaper[] | null> {
  const apiUrl =
    process.env.BACKEND_API_URL || "http://127.0.0.1:8000";

  try {
    const response = await fetch(`${apiUrl}/api/research-papers/`, {
      next: { revalidate: 300 },
    });

    if (!response.ok) {
      return null;
    }

    return response.json();
  } catch {
    return null;
  }
}

const PROJECT_DISPLAY_ORDER: Record<string, number> = {
  "ecosimulate": 0,
  "veridian-aqi": 1,
  "dialect-align": 2,
  "studying-redhead": 3,
  "1380": 4,
  "on-top-of-spotify": 5,
  "brackets": 6,
  "koshi-reach": 7,
  "aerocausal": 8,
  "aqua-sentinel": 9,
  "digital-twin": 10,
};

const PROJECT_STATUS_ORDER: Record<string, number> = {
  "Completed": 0,
  "Deployed": 0,
  "In Progress": 1,
  "On Hold": 2,
  "Planned": 3,
};

const PERSONAL_PROJECT_SLUGS = new Set([
  "1380",
  "on-top-of-spotify",
  "brackets",
  "digital-twin",
]);

// 138:0 is a private application, not a public API or GitHub project.
// Keep the public case-study card self-contained; do not mutate hosted data.
// If a canonical API record is added later, prefer it without duplicating the card.
const PRIVATE_1380_CASE_STUDY: Project = {
  id: "curated-public-case-study-1380",
  slug: "1380",
  title: "138:0 — Private Communication & Planning Platform",
  status: "Deployed",
  abstract:
    "A private full-stack PWA for conversations, journaling and shared routines. " +
    "Built with PostgreSQL authorization and revision-safe collaboration; " +
    "407 regression tests passed at its v1.0.0 release.",
  components: [
    { id: -13801, category: "Framework", name: "React" },
    { id: -13802, category: "Language", name: "TypeScript" },
    { id: -13803, category: "Infrastructure", name: "Supabase" },
    { id: -13804, category: "Database", name: "PostgreSQL" },
    { id: -13805, category: "Framework", name: "Vite" },
  ],
  metrics: [],
};

export default async function PortfolioRoot() {
  await connection();
  const [projects, papers] = await Promise.all([
    getProjects(),
    getResearchPapers(),
  ]);

  // Brackets has been paused; the legacy API still stores "In Progress".
  // Apply the public display status without changing the production database.
  const displayProjects = (
    projects.some((project) => project.slug === "1380")
      ? projects
      : [...projects, PRIVATE_1380_CASE_STUDY]
  ).map((project) =>
    project.slug === "brackets"
      ? { ...project, status: "On Hold" }
      : project
  );

  const orderedProjects = [...displayProjects].sort((a, b) => {
    const statusA = PROJECT_STATUS_ORDER[a.status] ?? 4;
    const statusB = PROJECT_STATUS_ORDER[b.status] ?? 4;

    if (statusA !== statusB) {
      return statusA - statusB;
    }

    const rankA =
      PROJECT_DISPLAY_ORDER[a.slug] ?? Number.MAX_SAFE_INTEGER;
    const rankB =
      PROJECT_DISPLAY_ORDER[b.slug] ?? Number.MAX_SAFE_INTEGER;

    return rankA - rankB || a.title.localeCompare(b.title);
  });

  const academicProjects = orderedProjects.filter(
    (project) => !PERSONAL_PROJECT_SLUGS.has(project.slug)
  );

  const personalProjects = orderedProjects.filter(
    (project) => PERSONAL_PROJECT_SLUGS.has(project.slug)
  );

  const skills = Array.from(
    new Map(
      displayProjects.filter((project) => project.status !== "Planned").flatMap((project) =>
        project.components.map(
          (component) =>
            [component.name.toLowerCase(), component.name] as const
        )
      )
    ).values()
  ).sort((a, b) => a.localeCompare(b));

  return (
    <main className="archive-page">
      <header className="mb-16 border-b-2 border-black pb-8">
        <p className="mb-4 font-mono text-xs uppercase tracking-[0.2em]">
          Research Archive / 2026
        </p>

        <h1 className="mb-3 text-4xl sm:text-5xl">
          Dharmesh Priyadarshi
        </h1>

        <p className="text-lg text-gray-600">
          Computer Science Graduate | Applied Machine Learning Research
        </p>

        <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between sm:gap-8">
          <p className="max-w-2xl text-sm text-gray-600">
            A technical archive documenting research,
            computational experiments, machine learning
            systems, and software architectures.
          </p>

          <nav
            aria-label="Alternate portfolio experience"
            className="shrink-0 self-end sm:self-auto"
          >
            <Link
              href="/steve"
              prefetch={false}
              aria-label="Enter the Steve portfolio experience"
              className="archive-mode-switch inline-flex min-h-11 items-center border border-black px-4 py-2 font-mono text-xs text-black transition-colors duration-200 hover:bg-black hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              The Steve Way
            </Link>
          </nav>
        </div>
      </header>

      <section className="mb-14 lg:mb-16">
        <div className="mb-8 flex items-baseline justify-between border-b border-black pb-3">
          <h2 className="text-xl uppercase tracking-wide">
            Academic Projects
          </h2>

          <span className="font-mono text-xs">
            {academicProjects.length.toString().padStart(2, "0")} ENTRIES
          </span>
        </div>

        {academicProjects.length === 0 ? (
          <p className="py-8 text-gray-600">
            No academic projects currently indexed.
          </p>
        ) : (
          <ProjectCarousel label="Academic projects">
            {academicProjects.map((project) => (
              <div className="snap-voxel" key={project.id}>
                <VoxelCard project={project} />
              </div>
            ))}
          </ProjectCarousel>
        )}
      </section>

      <section className="mb-14 lg:mb-16">
        <div className="mb-8 flex items-baseline justify-between border-b border-black pb-3">
          <h2 className="text-xl uppercase tracking-wide">
            Personal Projects
          </h2>

          <span className="font-mono text-xs">
            {personalProjects.length.toString().padStart(2, "0")} ENTRIES
          </span>
        </div>

        {personalProjects.length === 0 ? (
          <p className="py-8 text-gray-600">
            No personal projects currently indexed.
          </p>
        ) : (
          <ProjectCarousel label="Personal projects">
            {personalProjects.map((project) => (
              <div className="snap-voxel" key={project.id}>
                <VoxelCard
                  project={project}
                  category="personal"
                />
              </div>
            ))}
          </ProjectCarousel>
        )}
      </section>

      <section className="mb-14 lg:mb-16">
        <div className="mb-8 flex items-baseline justify-between border-b border-black pb-3">
          <h2 className="text-xl uppercase tracking-wide">
            Academic Publications
          </h2>

          <span className="font-mono text-xs">
            {papers === null
              ? "UNAVAILABLE"
              : `${papers.length.toString().padStart(2, "0")} ENTRIES`}
          </span>
        </div>

        {papers === null ? (
          <p className="py-8 text-gray-600">
            Publication records could not be retrieved.
          </p>
        ) : papers.length === 0 ? (
          <p className="py-8 text-gray-600">
            No academic publications currently indexed.
          </p>
        ) : (
          <div className="horizontal-matrix publication-matrix">
            {papers.map((paper) => (
              <ResearchPaperCard key={paper.id} paper={paper} />
            ))}
          </div>
        )}
      </section>

      <section className="mb-14 lg:mb-16">
        <div className="mb-8 flex items-baseline justify-between border-b border-black pb-3">
          <h2 className="text-xl uppercase tracking-wide">
            Technical Skills
          </h2>

          <span className="font-mono text-xs">
            {skills.length.toString().padStart(2, "0")} TECHNOLOGIES
          </span>
        </div>

        {skills.length === 0 ? (
          <p className="py-8 text-gray-600">
            No technologies currently indexed.
          </p>
        ) : (
          <div className="flex flex-wrap gap-3">
            {skills.map((skill) => (
              <span
                key={skill}
                className="border border-black bg-white px-4 py-2 font-mono text-sm"
              >
                {skill}
              </span>
            ))}
          </div>
        )}
      </section>

      <IdeasAndProposals />

      <footer className="mt-16 border-t-2 border-black pt-5 font-mono text-xs text-gray-500">
        <p>DHARMESH PRIYADARSHI - RESEARCH ARCHIVE</p>
        <p className="mt-2">
          Built with FastAPI | PostgreSQL | Next.js
        </p>
      </footer>
    </main>
  );
}
