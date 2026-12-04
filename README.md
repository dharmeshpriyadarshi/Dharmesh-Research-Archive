# Dharmesh Research Archive

**A research portfolio with two ways to explore: a structured academic archive and an interactive Minecraft-inspired 3D world.**

[**Live Portfolio**](https://dharmesh-research-archive.vercel.app/) · [**Explore Steve's World**](https://dharmesh-research-archive.vercel.app/steve)

---

## Overview

Dharmesh Research Archive is my personal research and software engineering portfolio, built to document academic projects, publications, technical experiments, and ongoing research.

Rather than presenting this work through a single interface, the platform offers two complementary experiences:

**The Non-Steve Way — Research Archive**

A structured, research-focused portfolio for exploring projects, experimental results, publications, technical skills, and research proposals.

**The Steve Way — Soulwitch's World**

An interactive Minecraft-inspired 3D environment where visitors enter the world as Steve, navigate a voxel landscape, open themed chests, and explore portfolio entries through a Book & Quill interface.

Both experiences share the same underlying purpose: presenting research and engineering work clearly, while offering different ways to discover it.

## Key Features

### Research Archive

- Categorized academic and personal projects
- Dedicated research and publication views
- Project descriptions, technical stacks, and reported experimental results
- Horizontal project navigation and interactive cards
- Technical skills and research proposals
- Server-rendered project and publication data
- Five-minute caching for public homepage API requests
- Direct navigation to the alternative 3D experience

The default portfolio is designed to remain lightweight and usable without initializing the 3D game.

### Soulwitch's World

The alternative portfolio provides a playable environment with:

- A custom Minecraft-style Steve character
- Animated exterior entrance and mandatory jump into the world
- Third-person camera and mouse-controlled navigation
- Keyboard movement, sprinting, and jumping
- World geometry and collision-aware interactions
- Five interactive portfolio chests
- Minecraft-inspired inventory interfaces
- Interactive Book & Quill project documentation
- Replayable entrance sequence
- Navigation back to the Research Archive

The game uses a single WebGL-based rendering experience, including a transition from the exterior character entrance into world gameplay.

### Five Portfolio Chests

The interactive world organizes **19 portfolio entries** across five categories:

| Category | Entries |
|---|---:|
| Academic Projects | 7 |
| Personal Projects | 3 |
| Publications | 2 |
| Technical Skills | 6 |
| Ideas & Proposals | 1 |
| **Total** | **19** |

Entries distinguish completed, in-progress, planned, and published work where applicable.

The inventory acts as an alternative way to access portfolio documentation rather than merely displaying decorative objects.

## Technical Architecture

The application combines a traditional research-platform architecture with a separately loaded 3D experience.

### Frontend

- Next.js 15 with the App Router
- React
- TypeScript
- Tailwind CSS
- Three.js
- React Three Fiber
- React Three Drei
- WebGL
- GLTF/GLB 3D assets

### Backend and Data

- Python
- FastAPI
- PostgreSQL
- Alembic database migrations
- API-based project and publication retrieval

### Deployment and Development

- Vercel for frontend deployment
- Render for hosted API services
- Git and GitHub
- GitHub Actions workflows
- Automated frontend and backend checks

## Architecture and Performance Decisions

### Separation of Portfolio Experiences

The Research Archive and Soulwitch's World use separate routes:

| Route | Purpose |
|---|---|
| `/` | Default Research Archive |
| `/steve` | Interactive 3D portfolio |

The Minecraft environment is dynamically loaded only when a compatible visitor enters the Steve experience.

This avoids requiring ordinary portfolio visitors to download and initialize the 3D renderer.

### Homepage Data Caching

The default homepage retrieves public project and publication data using Next.js server-side fetching with a five-minute revalidation interval.

This reduces repeated API requests while preserving runtime rendering.

### Desktop-Only Gameplay

Soulwitch's World is designed for desktop and laptop environments with a keyboard and mouse.

The playable experience requires a browser viewport of at least 1200 CSS pixels in width, along with fine-pointer and hover support.

Visitors using narrower or touch-oriented devices are shown a compatibility message and can return to the standard Research Archive.

### 3D Rendering

The game combines Three.js and React Three Fiber with:

- Animated character placement and transitions
- Separate exterior and in-world camera behaviour
- Frame-aware WebGL rendering
- Pointer-lock navigation
- Chest interactions and inventory overlays
- Interactive portfolio documentation

The desktop entrance and game-world navigation are separate interaction phases of the same experience.

## Gameplay Controls

| Control | Action |
|---|---|
| `W` | Move Steve toward the world during the entrance |
| `Space` | Jump into the world when prompted |
| `W A S D` | Move during gameplay |
| `Mouse` | Look around |
| `Shift` | Sprint |
| `Space` | Jump during gameplay |
| `E` | Interact with nearby chests |
| `Esc` | Release the mouse cursor |
| Resume Game | Recapture the mouse cursor |
| Replay entrance | Restart the entrance sequence |

The playable experience requires a compatible browser with WebGL 2 support.

## Research and Project Portfolio

The Research Archive includes academic research, applied machine learning, backend engineering, and software development work.

Featured projects include:

| Project | Area | Status |
|---|---|---|
| ECOSIMULATE | Environmental modelling and simulation | Completed |
| Veridian | Air-quality forecasting and machine learning | Completed project; manuscript in preparation |
| DialectAlign | Low-resource multilingual NLP | In progress |
| Studying Redhead | Planetary data analysis and Mars exploration | In progress |
| KoshiReach | Flood accessibility and resource optimization | Planned |
| AeroCausal | Environmental causal inference | Planned |
| AquaSentinel | Groundwater modelling and uncertainty | Planned |

The personal-project collection also includes Brackets, OnTopOfSpotify, and Digital Twin.

### Publications

**ECOSIMULATE — IEEE ICSCSA 2025**

Research on pollution mitigation and simulation using AI-driven environmental modelling.

[View publication DOI](https://doi.org/10.1109/ICSCSA66339.2025.11170787)

**Veridian — Manuscript in preparation**

Research on heterogeneous forecasting models for multi-city air-quality prediction.

The Veridian manuscript is not yet a published paper.

## Repository Structure

```text
Dharmesh-Research-Archive/
├── .github/
│   └── workflows/       # CI workflows
├── alembic/             # Database migration scripts
├── api/                 # Backend API modules
├── assets/
│   └── characters/      # Editable character assets
├── core/                # Backend configuration and shared logic
├── db/                  # Database components
├── docs/                # Development documentation
├── frontend/
│   ├── app/             # Next.js App Router pages
│   │   └── steve/       # Interactive portfolio experience
│   └── public/
│       └── models/      # 3D model assets
├── schemas/             # Data and API schemas
├── scripts/             # Supporting scripts
├── tests/               # Backend tests
├── alembic.ini
├── main.py
└── requirements.txt
```

This outline highlights the main application directories rather than every file in the repository.

## Getting Started

### Prerequisites

To work with the frontend, install:

- Node.js and npm
- Git

For the backend, a compatible Python environment and PostgreSQL configuration are required.

### Clone the Repository

```bash
git clone https://github.com/dharmeshpriyadarshi/Dharmesh-Research-Archive.git

cd Dharmesh-Research-Archive
```

### Frontend Setup

```bash
cd frontend
npm ci
```

Create a `.env.local` file inside `frontend/` and configure the backend API:

```env
BACKEND_API_URL=https://dharmesh-research-archive.onrender.com
```

Then run:

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

The interactive world is available at:

```text
http://localhost:3000/steve
```

The hosted API URL above is the existing public backend endpoint. A separately configured local backend can also be used.

### Backend Setup

The Python backend is located at the repository root, with application modules under `api/`, `core/`, `db/`, and `schemas/`.

Install its Python dependencies from:

```bash
pip install -r requirements.txt
```

A standalone local backend requires its own environment configuration and a compatible PostgreSQL database. Alembic migration files are provided under `alembic/`.

Database credentials and other sensitive configuration values must be supplied privately, not committed to Git.

### Production Build

From the `frontend/` directory:

```bash
npm run build
```

The application includes automated checks through GitHub Actions.

## Design Philosophy

This project was guided by three principles.

**Research should remain accessible.** The conventional portfolio remains the default and does not depend on the game renderer.

**Interaction should serve the content.** Chests, inventories, and books provide alternative ways to explore real portfolio entries.

**Creative engineering should remain maintainable.** The 3D world is isolated from the main archive, and the project uses separate development, preview, and production workflows.

The objective is not to turn research into a game, but to experiment with how technical work can be presented through interactive software.

## Live Deployment

**Research Archive**

https://dharmesh-research-archive.vercel.app/

**Soulwitch's World — Desktop Experience**

https://dharmesh-research-archive.vercel.app/steve

## Development Status

**Version 1 — Released, December 2026**

The integrated Research Archive and Soulwitch's World experiences are deployed.

Current scope includes the two-way theme navigation, playable desktop environment, portfolio inventories, Book & Quill viewer, and desktop compatibility fallback.

Future improvements, if undertaken, will be tracked separately from this release.

## Author

**Dharmesh Priyadarshi**

Computer Science Graduate | Applied Machine Learning Research

Research interests include data science, applied machine learning, environmental modelling, natural language processing, and software engineering.

[GitHub](https://github.com/dharmeshpriyadarshi) · [Live Portfolio](https://dharmesh-research-archive.vercel.app/)

---

*An archive for the work, and a world for exploring it.*

*Soulwitch's World is a personal Minecraft-inspired project and is not affiliated with Mojang or Microsoft.*
