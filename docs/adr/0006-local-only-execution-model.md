# ADR-0006: Local-Only Execution Model (CLI + Express Localhost)

## Status
Accepted

## Context
Initial iterations evaluated cloud deployments (Firebase Cloud Functions, GoDaddy cPanel shared hosting, Docker containers). The user confirmed that the target operational mode is strictly **local machine execution**:
- No cloud deployment.
- No public web hosting.
- Local command-line tool (CLI) and local browser interface (`http://localhost:3000`).

## Decision
1. Implement a **dual-entry local system**:
   - **CLI entry (`src/cli.ts`):** Executable via `npx tsx src/cli.ts` or globally installed `ocr-extract`.
   - **Web UI entry (`src/server.ts`):** Lightweight Express server serving static HTML/JS/CSS assets bundled within the local repository and listening on `http://localhost:3000`.
2. All static frontend assets (CSS, JS, icons) will be self-contained; no CDNs, external web fonts, or remote trackers will be loaded.
3. Temporary uploaded files will be stored in a local `.temp/` directory and cleaned up following extraction.

## Rationale
- Completely avoids cloud infrastructure costs, function timeout ceilings (e.g., Firebase 9-minute limit), and serverless memory limits.
- Guarantees strict offline privacy for scanned files and documents.
- Drastically simplifies the deployment and testing lifecycle.

## Consequences
- The tool runs within the local user's CPU and memory constraints.
- Long-running OCR jobs on large books (>50 pages) remain local, with progress communicated via terminal progress bars (CLI) or Server-Sent Events (Web UI).
