import Link from "next/link";
import type { Metadata } from "next";
import { MDXRemote } from "next-mdx-remote/rsc";
import remarkMath from "remark-math";
import remarkGfm from "remark-gfm";
import rehypeKatex from "rehype-katex";

export const metadata: Metadata = {
  title: "138:0 | Dharmesh Priyadarshi Research Archive",
  description:
    "An engineering case study of a private communication, journaling and collaborative planning PWA built with React, TypeScript, Supabase and PostgreSQL.",
};

// Public documentation only. No private deployment, repository, or member data.
const caseStudy = String.raw`## Project Overview

138:0 brings communication, personal writing, shared memories and everyday planning together in one private environment. Its literary-inspired interface is backed by distinct authentication, data, media and realtime services.

Developed for a deliberately restricted membership model, the application prioritizes ownership rules, concurrent updates, durable history and an installable experience. The initial private production version, **v1.0.0**, was released in December 2026.

## The Engineering Problem

A private communication application must do more than display messages. Conversations, photographs, personal records, shared plans and historical activities must remain accessible to authorized members without permitting unintended access or changes.

The main engineering goals were to combine **controlled access**, **reliable collaboration**, **historical continuity** and **responsive usability** without treating security or data preservation as afterthoughts.

## Implemented Functionality

### Communication and Personal Writing

Persistent conversations, private and shared journals, message search, chronological history, image and audio exchange, voice messages and author-controlled content management.

### Shared Workflows and Collections

Versioned agreements with independent acknowledgments, shared-resource deletion requests, personal profile collections, time-controlled letters, memory revisits and optional shared recommendation lists.

### Planning and Time Management

World clocks, countdowns, calendars, daily promises and upcoming events. Nested daily plans support individual completion tracking, streaks and preserved historical progress.

### Realtime Interactions

Authorized realtime updates keep shared application state responsive. A separate request-and-acknowledgment workflow uses durable identifiers to handle retries safely.

### Installable Experience

The application is a responsive progressive web app with standalone installation, light and dark modes and a consistent desktop/mobile interface.

## Technical Architecture

A **React and TypeScript** frontend built with **Vite** communicates with **Supabase Auth**, **PostgreSQL**, **private object storage** and **Realtime** services.

- **Authentication and authorization:** verified membership, PostgreSQL row-level security, ownership checks and restricted server-side functions.
- **Data and collaboration:** relational records, SQL migrations, transactions, optimistic revision checks and authenticated realtime notifications.
- **Media lifecycle:** authorized reservation, upload, publication and cleanup stages for private files.
- **Delivery and validation:** private Git repository, Vercel deployment, automated regression tests, database authorization audits and production acceptance checks.

## Selected Engineering Decisions

### Database-Enforced Access Control

Membership and ownership rules are enforced using PostgreSQL row-level security and restricted server-side functions. Hiding a control in the interface is not treated as sufficient authorization.

### Optimistic Concurrency

Revision checks and transactional updates reject stale or conflicting changes instead of silently overwriting newer shared records.

### Historical Planning Records

Versioned daily-plan templates and per-member progress preserve the meaning of past completions when a plan changes later.

### Idempotent Interactions

Stable request identifiers and acknowledgment logic ensure that retrying a durable interaction does not create duplicate requests or replace the first valid response.

### Private Media Management

An explicit reservation, upload, publication and cleanup workflow helps prevent orphaned media records and unintended exposure.

### Backup Integrity

Database and media exports were collected into encrypted archives and checked using SHA-256 digests. Integrity verification documents the release baseline but does not replace a complete disaster-recovery exercise.

## Initial Release Verification

The documented **v1.0.0 release checkpoint** recorded:

- **407** passing automated regression tests.
- **10/10** reported live-production acceptance checks passed.
- **8/8** reported installed-application acceptance checks passed.
- **2** verified encrypted release baseline archives.

The release process also included linting, a successful TypeScript production build, a point-in-time dependency audit with no reported findings, database-level authorization checks and encrypted backup verification. These figures refer to the release checkpoint, **not** to continuously monitored production health or a general security guarantee.

## Data Preservation and Current Limitations

The initial release included verified database and actual media exports, encrypted local archives and checksum comparisons of downloaded off-site copies. A **full isolated restoration remains a separate verification task**.

The application requires an internet connection for backend operations. Automated cloud-backup scheduling and comprehensive offline-first synchronization are **planned improvements**, not features shipped in v1.0.0.

## Access and Source Availability

138:0 is a completed initial release of an independent personal software project, developed for private use. Its source repository and production deployment are intentionally restricted. This case study documents engineering choices and release results without publishing personal records or providing access to the application.
`;

const technologies = [
  "React",
  "TypeScript",
  "Vite",
  "Supabase Auth",
  "PostgreSQL",
  "Row-Level Security",
  "Realtime",
  "Private Storage",
  "PWA",
  "Vercel",
];

export default function Project1380Page() {
  return (
    <main className="research-page">
      <header className="mb-10 border-b-2 border-black pb-6">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-3">
          <h1 className="text-3xl font-bold sm:text-4xl">
            138:0 — Private Communication &amp; Planning Platform
          </h1>

          <span className="bg-gray-100 px-3 py-1 font-mono text-sm uppercase text-gray-800">
            Private Release
          </span>
        </div>

        <p className="mt-4 font-mono text-sm text-gray-700">
          <Link href="/" className="hover:underline">
            ← Return to Archive
          </Link>
        </p>

        <p className="mt-5 max-w-3xl text-gray-700">
          A private full-stack progressive web application for realtime
          conversations, personal journaling and collaborative planning.
          Built with database-enforced access control, revision-safe shared
          workflows and reliable preservation of historical records.
        </p>

        <p className="mt-4 inline-block font-mono text-xs text-gray-700">
          Private repository — no public source code or live demo.
        </p>
      </header>

      <article className="research-content max-w-none">
        <MDXRemote
          source={caseStudy}
          options={{
            mdxOptions: {
              remarkPlugins: [remarkGfm, remarkMath],
              rehypePlugins: [rehypeKatex],
            },
          }}
        />
      </article>

      <footer className="mt-16 border-t border-gray-300 pt-6">
        <h2 className="mb-4 text-lg font-bold uppercase">
          System Architecture / Components
        </h2>
        <div className="flex flex-wrap gap-2 font-mono text-sm">
          {technologies.map((technology) => (
            <span key={technology} className="bg-black px-2 py-1 text-white">
              {technology}
            </span>
          ))}
        </div>
      </footer>
    </main>
  );
}
