# Battery

Enterprise deployment platform for AI-generated internal tools with SSO authentication, credential vaulting, and secure hosting.

## Overview

Battery lets anyone deploy AI-generated internal tools with enterprise-grade infrastructure. Users build tools with any AI coding assistant (Claude Code, Cursor, Lovable, etc.), then run `battery deploy` to get:

- **SSO Authentication**: WorkOS-powered single sign-on
- **Credential Vaulting**: Encrypted secret storage with Supabase vault
- **Secure Hosting**: Vercel deployment with auth gateway proxy
- **Framework Detection**: Automatic detection of Next.js, React, Python, and more
- **Credential Scanning**: Finds and extracts hardcoded secrets

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         Battery CLI                          │
│  • battery deploy    • battery scan    • battery login       │
└─────────────────────────────────────────────────────────────┘
                              │
        ┌─────────────────────┼─────────────────────┐
        ▼                     ▼                     ▼
┌───────────────┐    ┌────────────────┐    ┌──────────────┐
│   Dashboard   │    │   Supabase     │    │   Vercel     │
│   (Next.js)   │    │   Database     │    │   Hosting    │
│               │    │   + Vault      │    │              │
│   • Projects  │◄───┤   + Auth       │───►│   Deployed   │
│   • Audit     │    │   + RLS        │    │   Apps       │
│   • Activity  │    └────────────────┘    └──────────────┘
└───────────────┘             │
        ▲                     │
        │            ┌────────▼────────┐
        │            │     WorkOS      │
        └────────────┤   SSO Provider  │
                     └─────────────────┘
```

## Tech Stack

- **Language**: TypeScript
- **Package Manager**: pnpm workspaces
- **Build System**: Turborepo
- **Linting/Formatting**: Biome
- **Dashboard**: Next.js 15 + React 19
- **Database**: Supabase (PostgreSQL + pgsodium vault)
- **Auth**: WorkOS (SSO federation)
- **Deployment**: Vercel API (programmatic)
- **Testing**: Vitest (unit) + Playwright (E2E)

## Project Structure

```
battery/
├── apps/
│   └── dashboard/          # Next.js admin dashboard
│       ├── app/            # App router pages
│       ├── components/     # React components
│       ├── lib/            # Utilities and API clients
│       └── test/           # Tests and E2E specs
├── packages/
│   ├── cli/               # battery CLI tool
│   │   ├── src/
│   │   │   ├── commands/  # CLI commands (deploy, scan, etc.)
│   │   │   ├── services/  # Core services (Vercel, WorkOS, etc.)
│   │   │   └── utils/     # Helpers and utilities
│   │   └── test/
│   ├── scanner/           # Framework and credential detection
│   │   ├── src/
│   │   │   ├── framework/ # Framework detectors
│   │   │   ├── credentials/ # Secret scanning
│   │   │   └── audit/     # Vulnerability scanning
│   │   └── test/
│   └── shared/            # Shared types and constants
├── supabase/
│   ├── migrations/        # Database migrations
│   └── functions/         # Edge functions (auth gateway)
└── scripts/               # Utility scripts
```

## Getting Started

### Prerequisites

- **Node.js**: 18+ (20+ recommended)
- **pnpm**: 8+
- **Supabase CLI**: For local database development
- **GitHub CLI (gh)**: For repository operations

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/ADLenehan/battery.git
   cd battery
   ```

2. **Install dependencies**
   ```bash
   pnpm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```

   Fill in the required values:
   ```bash
   # Supabase
   SUPABASE_URL=https://your-project.supabase.co
   SUPABASE_SERVICE_KEY=your-service-key
   SUPABASE_ANON_KEY=your-anon-key

   # WorkOS (SSO)
   WORKOS_API_KEY=sk_test_...
   WORKOS_CLIENT_ID=client_...

   # Vercel (Deployment)
   VERCEL_TOKEN=your-vercel-token

   # Dashboard
   NEXT_PUBLIC_DASHBOARD_URL=http://localhost:3000
   ```

4. **Set up the database**
   ```bash
   # Link to your Supabase project
   npx supabase link --project-ref your-project-ref

   # Push migrations
   npx supabase db push

   # Or verify existing setup
   node verify-db.mjs
   ```

5. **Build all packages**
   ```bash
   pnpm build
   ```

### Development

#### Start the dashboard

```bash
cd apps/dashboard
pnpm dev
```

Dashboard runs at http://localhost:3000

#### Develop the CLI

```bash
cd packages/cli
pnpm build --watch
```

Test CLI commands:
```bash
node packages/cli/dist/index.js scan ./test-project
```

#### Run tests

```bash
# All tests
pnpm test

# Specific package
pnpm --filter @battery/scanner test

# Watch mode
pnpm --filter @battery/cli test --watch

# E2E tests
cd apps/dashboard
pnpm test:e2e
```

#### Lint and format

```bash
# Check all files
pnpm lint

# Fix issues
pnpm lint --write

# Type check
pnpm typecheck
```

## Key Components

### CLI (`packages/cli`)

The Battery CLI is the primary interface for developers:

- **`battery deploy <path>`**: Deploy a project to Vercel with auth gateway
- **`battery scan <path>`**: Scan for frameworks and credentials
- **`battery login`**: Authenticate with WorkOS
- **`battery whoami`**: Show current user

### Scanner (`packages/scanner`)

Handles framework detection and credential scanning:

- **Framework Detection**: Identifies Next.js, React, Vite, Streamlit, Flask, FastAPI, etc.
- **Credential Scanning**: Detects hardcoded secrets and environment variables
- **Security Audit**: Runs npm/pip audit for vulnerabilities

### Dashboard (`apps/dashboard`)

Next.js app for managing deployments:

- **Projects**: View and manage deployed projects
- **Credentials**: Secure credential vault management
- **Audit Log**: Track all organization activity
- **Activity**: Real-time deployment logs via Vercel API

### Database (`supabase/migrations`)

PostgreSQL with Supabase extensions:

- **Vault encryption**: Uses pgsodium for secret storage
- **Row-Level Security**: Org-scoped data access policies
- **Auth gateway**: Edge functions for SSO proxy
- **Audit logging**: Automatic audit trail for all operations

## Development Workflow

### Making Changes

1. **Create a feature branch**
   ```bash
   git checkout -b feature/your-feature-name
   ```

2. **Make your changes**
   - Follow existing code patterns
   - Add tests for new functionality
   - Update types in `packages/shared` if needed

3. **Test thoroughly**
   ```bash
   pnpm test
   pnpm lint
   pnpm typecheck
   ```

4. **Commit your changes**
   ```bash
   git add .
   git commit -m "Description of your changes"
   ```

5. **Push and create PR**
   ```bash
   git push origin feature/your-feature-name
   gh pr create
   ```

### Adding a New Framework Detector

1. Create detector in `packages/scanner/src/framework/detectors/`:
   ```typescript
   import type { FrameworkDetector } from "../detector";

   export const myFrameworkDetector: FrameworkDetector = {
     name: "My Framework",
     detect: async (projectPath: string) => {
       // Detection logic
       return {
         detected: true,
         confidence: 0.9,
         framework: "my-framework",
         buildCommand: "npm run build",
         outputDir: "dist"
       };
     }
   };
   ```

2. Register in `packages/scanner/src/framework/detector.ts`

3. Add tests in `packages/scanner/test/framework.test.ts`

### Adding a New CLI Command

1. Create command in `packages/cli/src/commands/`:
   ```typescript
   import { Command } from "commander";

   export function createMyCommand(): Command {
     return new Command("my-command")
       .description("Does something useful")
       .action(async () => {
         // Command logic
       });
   }
   ```

2. Register in `packages/cli/src/index.ts`

3. Add tests in `packages/cli/test/commands/`

## Database Migrations

### Creating a New Migration

```bash
# Create migration file
npx supabase migration new my_migration_name

# Edit the generated file in supabase/migrations/

# Apply locally
npx supabase db reset

# Push to remote
npx supabase db push
```

### Migration Best Practices

- Always include rollback logic when possible
- Test migrations on a staging database first
- Use transactions for multi-step migrations
- Document breaking changes clearly

## Testing

### Unit Tests (Vitest)

```bash
# Run all unit tests
pnpm test

# Watch mode
pnpm test --watch

# Coverage
pnpm test --coverage
```

### E2E Tests (Playwright)

```bash
cd apps/dashboard

# Run E2E tests
pnpm test:e2e

# Interactive UI mode
pnpm test:e2e:ui

# Debug mode
pnpm test:e2e --debug
```

### Test Fixtures

Test fixtures for credential scanning are in `packages/scanner/test/fixtures/`. These use obviously fake API keys (constructed with `.repeat()`) to avoid triggering GitHub's secret scanning.

## Contributing Guidelines

### Code Style

- Use TypeScript for all new code
- Follow existing naming conventions
- Keep functions small and focused
- Add JSDoc comments for public APIs
- Use meaningful variable names

### Git Conventions

- **Commit messages**: Use conventional commits format
  - `feat: Add new feature`
  - `fix: Resolve bug in scanner`
  - `docs: Update README`
  - `test: Add tests for CLI`
  - `refactor: Simplify auth logic`

- **Branch naming**:
  - `feature/description`
  - `fix/issue-number`
  - `docs/update-readme`

### Pull Request Process

1. Ensure all tests pass
2. Update documentation if needed
3. Add description of changes
4. Request review from maintainers
5. Address feedback
6. Squash commits if requested

## Deployment

### Dashboard Deployment (Vercel)

The dashboard auto-deploys from `main` via Vercel integration.

Manual deployment:
```bash
cd apps/dashboard
vercel --prod
```

### CLI Publishing

```bash
cd packages/cli
pnpm build
npm publish
```

## Troubleshooting

### Common Issues

**pnpm install fails**
- Ensure you're using Node 18+
- Try: `pnpm store prune && pnpm install`

**Database connection errors**
- Check your `SUPABASE_URL` and keys in `.env`
- Verify migrations are applied: `node verify-db.mjs`

**CLI commands not working**
- Rebuild: `pnpm --filter @battery/cli build`
- Check auth: `battery whoami`

**Tests failing**
- Clear caches: `pnpm test --clearCache`
- Rebuild: `pnpm build`

### Getting Help

- Check existing [issues](https://github.com/ADLenehan/battery/issues)
- Create a new issue with:
  - Description of the problem
  - Steps to reproduce
  - Expected vs actual behavior
  - Environment details (OS, Node version, etc.)

## Architecture Decisions

### Why Turborepo?

Turborepo provides efficient caching and parallelization for our monorepo, making builds and tests faster across all packages.

### Why Supabase?

Supabase gives us PostgreSQL with built-in vault encryption (pgsodium), Row-Level Security, and edge functions for the auth gateway - all critical for secure credential storage.

### Why WorkOS?

WorkOS handles enterprise SSO (SAML, OAuth) with a simple API, letting us support any identity provider without building custom integrations.

### Why Vercel?

Vercel's API enables programmatic deployments with excellent Next.js support and global CDN - perfect for deploying user projects at scale.

## License

MIT

## Contributors

Built with [Claude Code](https://claude.com/claude-code)

---

**Questions?** Open an issue or reach out to the maintainers.
