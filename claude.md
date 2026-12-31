# deepshaswat.com - Project Memory

## What This Project Is

**deepshaswat.com** is a modern newsletter platform with a custom CMS built as a monorepo. It powers a personal blog and newsletter service with a Notion-style editor, allowing content creation, management, and distribution to subscribers.

## Tech Stack

| Technology       | Purpose                               |
| ---------------- | ------------------------------------- |
| **Yarn**         | Package manager (DO NOT use npm/pnpm) |
| **Turborepo**    | Monorepo build system                 |
| **Next.js 16**   | Frontend framework (App Router)       |
| **Prisma 5.13**  | ORM for MongoDB                       |
| **MongoDB**      | Database                              |
| **Clerk**        | Authentication                        |
| **Resend**       | Email & newsletter delivery           |
| **PostHog**      | Analytics                             |
| **AWS S3**       | Media storage                         |
| **Redis**        | Caching (DigitalOcean)                |
| **BlockNote**    | Rich text editor                      |
| **Tailwind CSS** | Styling                               |
| **Shadcn/ui**    | Component library                     |

## Architecture Overview

```
deepshaswat.com/
├── apps/
│   ├── web/          # Public-facing website (port 3000)
│   └── admin/        # CMS dashboard (port 3001)
├── packages/
│   ├── db/           # Prisma client & Redis
│   ├── actions/      # Server actions & business logic
│   ├── ui/           # Shared React components
│   ├── schema/       # Zod validation schemas
│   ├── store/        # Shared client state
│   ├── config-tailwind/    # Shared Tailwind config
│   ├── config-typescript/  # Shared TypeScript config
│   └── config-eslint/      # Shared ESLint config
└── turbo.json        # Turborepo configuration
```

## Data Flow

```
User (Web/Admin)
  ↓
Next.js App (Client)
  ↓
Server Actions (actions package)
  ↓
Prisma Client + MongoDB
  ↓
Redis Cache Layer
  ↓
Email Delivery (Resend) / Storage (S3)
```

## What Has Been Done

### Core Features (Completed)

- Blog creation and editing with Notion-style BlockNote editor
- Newsletter management and sending via Resend
- Member subscription management
- Post scheduling with cron-based publishing
- Tag management system
- SEO optimization with comprehensive metadata
- Redis caching for blog content
- Dark/light theme support
- Command palette (kbar) for quick navigation
- RSS feed generation
- Sitemap generation for SEO
- PostHog analytics integration
- AWS S3 image uploads
- Contact form with email notifications

### Admin Features (Completed)

- Post CRUD operations (create, read, update, delete)
- Draft/Published/Scheduled post states
- Featured post management
- Tag creation and assignment
- Member management (add, view, unsubscribe)
- Role-based access (ADMIN, OWNER, WRITER)

### Web Features (Completed)

- Landing page
- Blog/Articles listing
- Newsletter subscription
- Individual post reader with BlockNote rendering
- About, Projects, Library, Uses, Links pages
- Contact form
- Unsubscribe functionality

## How We Work

This repo is public. Never write keys, internal addresses, customer data or private project names into it.

### From an order to production

1. The owner gives the order. Talking about a plan is not an order.
2. Work on a branch of its own, never on `main`. Everything of a round goes into that one branch and one pull request, with the fixes that turn up on the way.
3. Read the code the change touches and list the cases before building. For a bug, write the failing test first.
4. Run the types, lint and tests of what you touched: `yarn type-check`, `yarn lint`, `yarn test:run`.
5. For anything a person sees, take pictures at 390 px and 1280 px and look at them.
6. Review the diff with `/code-review`. Fix what it finds, for at most three rounds.
7. Merge the latest `main` into the branch, then push once and open a pull request.
8. The owner merges when every GitHub check is green.
9. Open the live page and look at it. Then delete the merged branch, on GitHub and locally.

The owner alone decides on: the go for a build, every push and merge, a new design, and anything that costs money, publishes or sends mail.

### Skills and plugins

| When                         | Use                                                                                              |
| ---------------------------- | ------------------------------------------------------------------------------------------------ |
| Any writing                  | `unslop`                                                                                         |
| Any `.ts` or `.tsx`          | `typescript-best-practices`, `principle-type-system-discipline`, `principle-boundary-discipline` |
| React and Next.js code       | `vercel:react-best-practices`                                                                    |
| Anything a person looks at   | `ux-laws`, and `frontend-design` for a new page                                                  |
| Every diff before a push     | `/code-review`                                                                                   |
| Sign-in, server actions, API | `/security-review`                                                                               |
| Is it over-built?            | `ponytail:ponytail-review`                                                                       |
| A large or messy diff        | `thermo-nuclear-code-quality-review`                                                             |
| This file is out of date     | `claude-md-management:claude-md-improver`                                                        |

`graphify` is optional here, because plain search is quick enough at this size. Its output folder is ignored by git.

### Server actions are public addresses

Anyone can call any function exported from a `"use server"` file over HTTP, on the public site too.

- An admin action calls `await requireAdmin()` first (`packages/actions/src/common/require-admin.ts`).
- A helper that is not an action lives in a file without `"use server"`. Route handlers import it from `@repo/actions/server`.
- `__tests__/security/actions-auth.test.ts` calls every action signed out and fails when one answers. A public action has to be listed there, with the reason.

## Restrictions & Constraints

### Technical Constraints

- **Yarn only** - Do not use npm or pnpm for package management
- MongoDB only (no SQL databases)
- Clerk for authentication (no custom auth)
- Resend for emails (rate limits apply)
- Redis caching requires DigitalOcean managed Redis

### Code Patterns to Follow

- Server actions in `packages/actions` for all data mutations
- Shared components in `packages/ui`
- Shared client state via the atoms in `packages/store` (`src/atom.ts`)
- Zod schemas for validation in `packages/schema`
- All database access through Prisma client in `packages/db`

### Environment Variables Required

```
# Database
DATABASE_URL=

# Clerk
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=

# Resend
RESEND_API_KEY=
RESEND_AUDIENCE_ID=

# AWS S3
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
AWS_S3_BUCKET_NAME=
AWS_REGION=

# Redis
REDIS_URL=

# PostHog
NEXT_PUBLIC_POSTHOG_KEY=
NEXT_PUBLIC_POSTHOG_HOST=
```

## What Needs To Be Done

### Pending Features

- [ ] Email template customization UI
- [ ] Analytics dashboard in admin
- [ ] Member segmentation for targeted newsletters
- [ ] A/B testing for email subject lines
- [ ] Commenting system for blog posts
- [ ] Social sharing optimization
- [ ] Email preview before sending
- [ ] Bulk post operations (archive, delete)
- [ ] Post version history
- [ ] Collaborative editing

### Technical Debt

- [ ] Add comprehensive test coverage
- [ ] Implement proper error boundaries
- [ ] Add loading states for all async operations
- [ ] Optimize image loading with blur placeholders
- [ ] Add rate limiting for API routes

### Performance Improvements

- [ ] Implement ISR for frequently accessed pages
- [ ] Add CDN for static assets
- [ ] Optimize database queries with proper indexing
- [ ] Implement connection pooling for high traffic

## Commands

**IMPORTANT: This project uses Yarn. Do not use npm or pnpm.**

```bash
# Development
yarn dev           # Start all apps in dev mode
yarn build         # Build all apps
yarn lint          # Run ESLint
yarn type-check    # TypeScript type checking
yarn clean         # Clean build artifacts

# Database
yarn db:generate   # Generate Prisma client
yarn db:push       # Push schema to database
```

## Key Files Reference

| File                                                       | Purpose              |
| ---------------------------------------------------------- | -------------------- |
| `apps/web/app/page.tsx`                                    | Landing page         |
| `apps/admin/app/(posts)/editor/[id]/page.tsx`              | Post editor          |
| `packages/actions/src/admin/crud-posts.ts`                 | Post CRUD operations |
| `packages/actions/src/common/resend.ts`                    | Email sending logic  |
| `packages/db/prisma/schema.prisma`                         | Database schema      |
| `packages/ui/src/components/web/articles/blog-content.tsx` | Blog reader          |
| `packages/store/src/atoms/post.ts`                         | Post state atoms     |
