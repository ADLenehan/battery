# Battery

Battery is an enterprise deployment platform that lets anyone deploy AI-generated internal tools with SSO authentication, credential vaulting, and secure hosting. Users build tools with any AI coding assistant (Claude Code, Cursor, Lovable, etc.), then run `battery deploy` to get enterprise-grade infrastructure without writing infrastructure code.

## Stack

- **Language**: TypeScript
- **Package Manager**: pnpm workspaces
- **Build System**: Turborepo
- **Linting/Formatting**: Biome
- **Dashboard**: Next.js (hosted on Vercel)
- **Database**: Supabase (PostgreSQL + credential vault)
- **Auth**: WorkOS (SSO federation)
- **Deployment**: Vercel API (programmatic)

## Monorepo Structure

```
packages/
  cli/          # battery CLI - deploy, scan, manage commands
  scanner/      # Framework detection, credential scanning
  shared/       # Shared types, utilities, constants
apps/
  dashboard/    # Next.js admin dashboard
```

## Commands

```bash
pnpm build      # Build all packages
pnpm test       # Run all tests
pnpm lint       # Lint with Biome
pnpm typecheck  # TypeScript type checking
```

## Key Concepts

- **Credential Scanning**: Detects hardcoded secrets and .env references, extracts to Battery vault
- **Auth Gateway**: Wraps deployed apps with WorkOS SSO
- **Framework Detection**: Identifies Next.js, React, Vite, Streamlit, etc.
