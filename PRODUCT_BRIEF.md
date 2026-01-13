cat > PRODUCT_BRIEF.md << 'EOF'
# Battery

## Batteries Included for Internal Tools

**One sentence:** Battery lets anyone deploy AI-generated internal tools with enterprise-grade authentication, data connections, and security—without writing infrastructure code.

## The Problem

You just built an internal tool using Claude Code, Cursor, or Lovable. It works on your laptop. Now what?

- IT won't let you deploy it without SSO
- You can't connect it to your company's Snowflake/Postgres without security review
- Hosting on Vercel means anyone with the URL can access it
- You could ask engineering, but they're 6 weeks backlogged

**The result:** Your tool dies in a folder.

Battery fixes this.

## What Battery Does

**You build wherever you want** → Claude Code, Cursor, Lovable, Replit, v0, Bolt

**You deploy to Battery** → `battery deploy ./my-app`

**Battery adds everything else:**
- Authentication (your company's SSO via WorkOS)
- Credential extraction & vaulting (secrets never in code)
- Hosting (via Vercel under the hood)
- Audit logs (who accessed what, when)
- IT admin dashboard (visibility across all tools)

**Time to deploy:** Under 5 minutes.

## Phase 1 Architecture (MVP - Retrofit)

User already built something with Claude Code. Code might have credentials hardcoded or in .env.
```
$ battery deploy ./my-dashboard

Scanning...
├── Detected: Next.js
├── Found credentials:
│   ├── SNOWFLAKE_PASSWORD in .env
│   └── SALESFORCE_TOKEN in lib/api.ts (hardcoded!)

Security retrofit:
├── Extracted 2 credentials → Battery Vault
├── Rewrote .env references → Battery runtime injection
├── Flagged hardcoded secret → [MANUAL FIX REQUIRED]

Auth:
├── No auth detected
├── Adding Battery Auth Gateway (WorkOS SSO)

Deploying to Vercel...
✓ Live at: dashboard.acme.battery.app
```

## Phase 2 Architecture (Future - Upstream)

Battery generates a Claude Code skill for each company. When employees build tools, Claude already knows to use Battery SDK. Code is enterprise-ready from line 1. Deploy is trivial.

(Not building this yet, but Phase 1 architecture should not preclude it)

## Tech Stack

**Battery SaaS:**
- Next.js dashboard (hosted on Vercel)
- Supabase (Battery's DB + credential vault)
- WorkOS (SSO federation for customer apps)
- Stripe (billing - per tool deployed)

**CLI:**
- TypeScript
- Framework detection (Next.js, React, Vite, Streamlit, etc.)
- Credential scanning (gitleaks patterns + custom)
- Vercel API (programmatic deployment)
- Auth proxy injection (Pomerium or Cloudflare Access pattern)

**What we're NOT building (use existing):**
- Hosting infrastructure (Vercel)
- Auth system (WorkOS)
- Data proxy (Phase 2)

## Key User Flows

**Flow 1: Deploy a tool**
1. `battery deploy ./my-app`
2. CLI scans for framework, credentials, security issues
3. Extracts credentials → Battery vault
4. Deploys to Vercel via API
5. Configures auth proxy (requires SSO)
6. Returns live URL

**Flow 2: IT Admin reviews tools**
1. Login to Battery dashboard
2. See all deployed tools across org
3. View audit logs per tool
4. Revoke access / kill switch

**Flow 3: Connect SSO (one-time)**
1. IT admin connects Okta/Azure AD via WorkOS
2. All future deploys automatically require SSO
EOF