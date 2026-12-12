# DueNoted - Project Context

## Project Overview

**DueNoted** (branded as **DueNoted**) is a personal management SaaS application designed to help users track subscriptions, documents, and reminders. It features a modern dashboard, JWT-based authentication system with refresh token rotation, administrative tools, and comprehensive audit logging.

## Tech Stack

- **Framework:** Next.js 16.1 (App Router) with React 19.2
- **Language:** TypeScript 5
- **Database:** SQLite, PostgreSQL, or MySQL (via MikroORM 6.6)
- **State Management:** Zustand for centralized state management
- **Service Layer:** Service-oriented architecture with dedicated services per entity
- **Styling:** TailwindCSS v4
- **UI Components:** Radix UI primitives + custom Shadcn-inspired components
- **Authentication:** JWT (using `jose`), refresh token rotation, `bcrypt` for hashing
- **Form Handling:** React Hook Form + Zod
- **Testing:** Vitest (unit), Playwright (E2E)
- **Utilities:** `date-fns`, `pino` (structured logging), `sonner` (toast notifications)
- **Email:** Nodemailer with configurable SMTP
- **Internationalization:** Custom i18n support
- **MCP Integration:** Model Context Protocol server for AI tool interoperability

## Setup & Installation

1.  **Install dependencies:**

    ```bash
    npm install
    ```

2.  **Environment Configuration:**
    Copy `.env.example` to `.env` and configure:

    ```bash
    cp .env.example .env
    ```

    Required environment variables:
    - `NEXT_PUBLIC_APP_NAME`: Application name (default: "DueNoted")
    - `DATABASE_URL`: SQLite database path (default: `file:./data/noteme.db`)
    - `JWT_SECRET`: Secure random string (at least 32 characters)
    - `JWT_EXPIRES_IN`: JWT expiration time (default: `15m`)
    - `CRON_SECRET`: Secret token for cron job endpoints
    - `SMTP_*`: Optional email configuration

3.  **Database Setup:**
    Ensure migrations are applied:

    ```bash
    npm run db:migrate
    ```

    (Optional) Seed the database:

    ```bash
    npm run db:seed
    npm run db:seed:demo  # For demo data
    ```

4.  **Run Development Server:**
    ```bash
    npm run dev
    ```
    Access the app at `http://localhost:3000`.

## Key Scripts

- `npm run dev`: Start development server.
- `npm run build`: Build the application for production.
- `npm run start`: Start the production server.
- `npm run lint`: Run ESLint.
- `npm run typecheck`: Run TypeScript compiler check.
- `npm run format`: Format code with Prettier.
- `npm run test`: Run unit tests (Vitest).
- `npm run test:watch`: Run tests in watch mode.
- `npm run test:e2e`: Run all E2E tests (Playwright).
- `npm run test:e2e:ui`: Run UI E2E tests only.
- `npm run test:e2e:api`: Run API E2E tests only.
- `npm run db:migrate`: Apply database migrations.
- `npm run db:seed`: Seed database with initial data.
- `npm run db:seed:demo`: Seed database with demo data.
- `npm run db:reset`: Drop, migrate, and reseed database.

## Project Structure

- **`src/app`**: Next.js App Router pages and layouts.
  - `(auth)`: Authentication routes (login, register, forgot-password, reset-password).
  - `(dashboard)`: Main app interface with sidebar layout.
    - `admin`: Admin panel (users, categories, settings).
    - `categories`: Category management.
    - `documents`: Document tracking with detail views.
    - `notifications`: In-app notifications.
    - `reminders`: Reminder management with calendar view.
    - `settings`: User preferences and document types.
    - `subscriptions`: Subscription tracking with detail views.
  - `api`: Backend API routes (auth, admin, categories, documents, notifications, reminders, stats, subscriptions).
  - `docs`: Swagger API documentation page.
  - `email-templates`: Email template generators.
- **`src/components`**: React components.
  - `admin`: Admin-specific components (sortable category list).
  - `auth`: Authentication-related components (login content).
  - `dashboard`: Dashboard widgets (stats cards, charts, upcoming items).
  - `documents`: Document-specific components.
  - `forms`: Zod-validated forms (login, register, subscription, document, reminder, etc.).
  - `layout`: Layout components (header, sidebar, footer).
  - `settings`: Settings-related components.
  - `shared`: Reusable shared components (data tables, cards, modals, badges, etc.).
  - `subscriptions`: Subscription-specific components.
  - `ui`: Reusable UI primitives (buttons, dialogs, forms, etc.).
- **`src/config`**: Configuration objects (categories, currencies, documents, locales, reminders, subscriptions, users).
- **`src/entities`**: MikroORM entity definitions (User, Subscription, Document, Category, Reminder, Notification, AuditLog, RefreshToken, PasswordResetToken, DocumentType, Setting).
- **`src/hooks`**: Custom React hooks (auth, categories, documents, notifications, reminders, subscriptions, etc.).
- **`src/lib`**: Utilities and core logic.
  - `api-wrapper.ts`: API handler wrapper with error handling.
  - `audit-logger.ts`: Audit logging for security events.
  - `billing.ts`: Billing cycle calculations.
  - `client-logger.ts`: Client-side structured logging.
  - `cron/`: Scheduled task handlers (reminders, subscriptions).
  - `db.ts`: MikroORM database connection.
  - `email.ts`: Email sending functionality.
  - `errors.ts`: Custom error classes.
  - `i18n.ts`: Internationalization support.
  - `jwt.ts`: JWT token generation and validation.
  - `logger.ts`: Pino structured logger (server).
  - `password.ts`: Password hashing and validation.
  - `services/`: Service layer for business logic (CategoryService, DocumentService, NotificationService, ReminderService, SubscriptionService, UserService).
  - `settings.ts`: Application settings management.
  - `swagger.ts`: API documentation generation.
  - `token.ts`: Token generation utilities.
  - `urgency.ts`: Urgency calculation for reminders.
  - `validation.ts`: Zod validation schemas.
  - `webhook.ts`: Webhook notification support.
- **`src/providers`**: React context providers (auth, locale, theme).
- **`src/seeders`**: Database seeders (DatabaseSeeder, DemoDataSeeder).
- **`src/store`**: Zustand state management stores (auth, subscriptions, documents, categories, reminders, notifications, users, settings, ui, dashboard, integrations, api-keys).
- **`src/tests`**: Test setup and configuration.
- **`src/types`**: TypeScript type definitions.
- **`src/middleware.ts`**: Route protection, auth verification, rate limiting.
- **`data`**: SQLite database file location.
- **`migrations`**: Database migration files.
- **`e2e`**: Playwright E2E test configuration and specs.

## Developer Guidelines

### Naming Conventions

- **Files & Folders:**
  - Components, Hooks, Utilities: `kebab-case.ts(x)` (e.g., `button.tsx`, `use-auth.ts`, `api-wrapper.ts`).
  - Next.js Routes: Standard `page.tsx`, `layout.tsx`, `route.ts`.
  - Entities: `PascalCase.ts` (e.g., `User.ts`, `Document.ts`).
- **Code Entities:**
  - Components: `PascalCase` (e.g., `function Button(...)`).
  - Hooks: `camelCase` starting with `use` (e.g., `useAuth`).
  - Classes/Entities: `PascalCase`.
  - Constants: `UPPER_SNAKE_CASE` (mostly).

### Coding Standards

- **Imports:** Use the `@/` alias for the `src` root (e.g., `import { cn } from '@/lib/utils'`).
- **Exports:** Prefer **Named Exports** for components and utilities (e.g., `export { Button }`).
- **Styling:**
  - Use **Tailwind CSS** utility classes.
  - Use `cn()` utility for conditional class merging.
  - Use `cva()` for component variants.
- **Types:**
  - Strict typing with TypeScript.
  - Avoid `any` where possible.
  - Define component props explicitly.
- **Logging:** Use the structured logger (`src/lib/logger.ts`) instead of `console.log`.

### Architecture & Patterns

- **API Handling:**
  - Wrap all API route handlers with `apiHandler` (from `@/lib/api-wrapper`).
  - Throw specific error classes (`AppError`, `ValidationError`, `AuthError`, `ForbiddenError`, `NotFoundError`) from `@/lib/errors`.
  - Response format is standardized: `{ success: boolean, message: string, data?: any, errors?: any }`.
  - Include test files alongside API routes (`*.route.test.ts`).

- **Authentication:**
  - Use `useAuth()` hook for accessing user state and methods (`login`, `register`, `logout`).
  - Authentication state is managed via `AuthProvider` (`@/providers/auth-provider`).
  - Silent refresh mechanism runs every 14 minutes.
  - Refresh token rotation for enhanced security.
  - Middleware (`src/middleware.ts`) protects routes and passes `x-user-id` and `x-user-role` headers to API routes.

- **Authorization:**
  - User roles: `ADMIN`, `USER` (defined in `UserRole` enum).
  - Admin-only routes are protected via role checks.
  - Admin routes: `/admin/*` (both dashboard and API).

- **State Management:**
  - Zustand stores provide centralized state management for application domains.
  - Stores are located in `src/store/` and include:
    - `use-auth-store.ts`: Authentication state and JWT management
    - `use-subscription-store.ts`: Subscription data and operations
    - `use-document-store.ts`: Document data and operations
    - `use-category-store.ts`: Category data and operations
    - `use-reminder-store.ts`: Reminder data and operations
    - `use-notification-store.ts`: In-app notifications
    - `use-users-store.ts`: User management (admin)
    - `use-settings-store.ts`: Application settings and admin configuration
    - `use-ui-store.ts`: UI state (sidebar, modals, etc.)
    - `use-dashboard-store.ts`: Dashboard data and statistics
    - `use-integrations-store.ts`: Third-party integrations
    - `use-api-keys-store.ts`: API key management
  - Each store includes state properties and async actions for CRUD operations.
  - Components can consume stores directly or through simplified hooks in `src/hooks/`.
  - Direct store usage: `const { user, login } = useAuthStore((state) => ({ user: state.user, login: state.login }));`
  - Hook usage (recommended): `const { user, login } = useAuth();`
  - Stores handle API calls, loading states, error handling, and toast notifications.

- **Forms:**
  - Use `react-hook-form` for form state management.
  - Use `zod` for schema validation and type inference.
  - Validation schemas are located in `@/lib/validation`.

- **Database:**
  - Use **MikroORM** for all database interactions.
  - Define entities in `src/entities`.
  - All entities extend `BaseEntity` for common fields (id, createdAt, updatedAt).
  - Always create migrations for schema changes: `npm run db:migrate:create`.
  - Use `persist().flush()` instead of deprecated `persistAndFlush()`.

- **Service Layer:**
  - Service-oriented architecture with dedicated services in `src/lib/services/`.
  - Services encapsulate business logic and data access for each entity.
  - Available services:
    - `CategoryService`: Category CRUD operations
    - `DocumentService`: Document management operations
    - `NotificationService`: Notification creation and delivery
    - `ReminderService`: Reminder scheduling and management
    - `SubscriptionService`: Subscription tracking and billing
    - `UserService`: User management and authentication
  - Services use the `BaseRepository` pattern for consistent data access.
  - All database operations should go through services, not directly from API routes or components.

- **Cron Jobs:**
  - Scheduled tasks are in `src/lib/cron/`.
  - Endpoints are protected via `CRON_SECRET`.
  - Includes: reminder checking, subscription billing updates, document expiration.

- **Audit Logging:**
  - Security-sensitive actions are logged via `src/lib/audit-logger.ts`.
  - Events tracked: admin actions, auth events, security events.
  - Audit logs stored in `AuditLog` entity.

- **Email:**
  - Configurable SMTP via admin settings.
  - Templates in `src/app/email-templates/`.
  - Sends: password reset, reminder notifications, test emails.

- **Testing:**
  - Unit tests: Vitest with `*.test.ts` alongside source files.
  - E2E tests: Playwright in `e2e/` directory.
  - Run all tests: `npm run test` and `npm run test:e2e`.

- **MCP Integration:**
  - Endpoint `/api/mcp` (`src/app/api/mcp/route.ts`) uses the SDK `WebStandardStreamableHTTPServerTransport`, stateless, JSON response mode. Auth is an API key (`x-api-key` or `Authorization: Bearer sk_...`).
  - Tools live in `src/lib/mcp/tools/*.ts` and are registered in `src/lib/mcp/server.ts`. Only the `tools` capability is advertised.
  - Every tool must call `requireMcpScope(extra, '<resource>:<action>')`. The permission matrix is in `src/lib/api-scopes.ts` (read-only: read; sync: read + create; full-access: all; `import:*` is full-access only).
  - New REST routes must authenticate with `getAuthenticatedUserWithScope('<resource>:<action>')` from `src/lib/auth-helpers.ts`, so API keys get the same scope checks. `/api/admin/**`, `/api/users/**` and `/api/settings/**` reject API keys (`src/proxy.ts`).
  - E2E tests: `e2e/api/mcp.spec.ts`.
  - Details: [`docs/MCP_SERVER.md`](docs/MCP_SERVER.md).

### Security Considerations

- All passwords hashed with `bcrypt` (cost factor 10).
- JWT tokens with enhanced security:
  - Short expiration (15m) + refresh token rotation.
  - Includes `iss` (issuer), `aud` (audience), `sub` (subject), and `jti` (JWT ID) claims.
  - Environment variables: `JWT_ISSUER`, `JWT_AUDIENCE`.
  - Backward compatible: existing tokens without these claims continue to work.
- Rate limiting on API endpoints via middleware.
- Input validation via Zod schemas.
- CSRF protection via Next.js built-in mechanisms.
- SQL injection protection via MikroORM parameterized queries.
- Audit logging for admin and security events.
