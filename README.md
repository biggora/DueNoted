# DueNoted

A self-hosted personal management application designed to help you track subscriptions, documents, and reminders. Features a modern dashboard, JWT-based authentication with refresh token rotation, administrative tools, and comprehensive audit logging.

![Version](https://img.shields.io/badge/version-0.1.0-blue)
![Next.js](https://img.shields.io/badge/Next.js-16.1-black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)

## Features

- **First User Admin**: The first registered user automatically becomes an administrator, with subsequent users defaulting to the standard user role.
- **Subscription Management**: Track recurring payments, billing cycles, and costs with archive support.
- **Document Management**: Monitor expiry dates for passports, visas, insurance, and more with custom document types.
- **Reminders**: Customizable alerts via in-app notifications and email (SMTP).
- **Dashboard**: Visual overview of upcoming events, spending by category, and recent activity using interactive charts.
- **Admin Panel**: User management, category management with drag-and-drop reordering, system settings, SMTP/webhook configuration.
- **Data Portability**: Import and export data via CSV.
- **Self-Hosted**: Your data stays with you - SQLite (default), PostgreSQL, or MySQL support.
- **Modern UI**: Built with Next.js, Tailwind CSS v4, and Radix UI.
- **State Management**: Zustand stores for efficient global state management across the application.
- **Service Layer**: Service-oriented architecture for clean separation of business logic.
- **Enhanced JWT Security**: Tokens include issuer, audience, subject, and JTI claims with strict validation.
- **Backward Compatible**: Existing user tokens continue to work seamlessly.
- **Audit Logging**: Comprehensive logging for admin and security events.
- **Internationalization**: Multi-language support.
- **API Documentation**: Interactive Swagger documentation at `/docs`.
- **MCP Integration**: Model Context Protocol server for AI tool interoperability.
- **Testing**: Vitest unit tests and Playwright E2E tests.

## Tech Stack

- **Framework**: Next.js 16.1 (App Router) with React 19.2
- **Language**: TypeScript 5
- **Database**: SQLite (default), PostgreSQL, MySQL via MikroORM 6.6
- **State Management**: Zustand for global state
- **Styling**: Tailwind CSS v4
- **UI Components**: Radix UI primitives
- **Authentication**: JWT (jose) with enhanced security claims (iss, aud, sub, jti, typ)
- **Form Handling**: React Hook Form + Zod
- **Visualization**: Recharts
- **Utilities**: dnd-kit (drag-and-drop), csv-parse, uuid, date-fns
- **Testing**: Vitest (unit), Playwright (E2E)
- **Email**: Nodemailer with configurable SMTP
- **Logging**: Pino structured logging
- **MCP SDK**: @modelcontextprotocol/sdk for AI tool integration

## Getting Started

### Prerequisites

- Node.js 22+
- npm

### Installation

1. **Clone the repository:**

   ```bash
   git clone https://github.com/biggora/DueNoted.git
   cd DueNoted
   ```

2. **Install dependencies:**

   ```bash
   npm install
   ```

3. **Environment Setup:**

   Copy `.env.example` to `.env`:

   ```bash
   cp .env.example .env
   ```

   Update `.env` with your secure keys. Required variables:
   - `JWT_SECRET`: Secure random string (at least 32 characters)
   - `APP_URL`: Public base URL for OAuth redirects and email links (default: `http://localhost:3000`)
   - `JWT_ISSUER`: JWT issuer claim (default: `duenoted`)
   - `JWT_AUDIENCE`: JWT audience claim (default: `duenoted-api`)
   - `CRON_SECRET`: Secret token for cron job endpoints
   - `DATABASE_URL`: SQLite database path (default: `file:./data/noteme.db`)

4. **Database Setup:**

   Run migrations and seed data:

   ```bash
   npm run db:migrate
   npm run db:seed          # Optional: initial data
   npm run db:seed:demo     # Optional: demo data
   ```

5. **Run Development Server:**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000) in your browser.

## Available Scripts

| Command                | Description                |
| ---------------------- | -------------------------- |
| `npm run dev`          | Start development server   |
| `npm run build`        | Build for production       |
| `npm run start`        | Start production server    |
| `npm run lint`         | Run ESLint                 |
| `npm run typecheck`    | Run TypeScript check       |
| `npm run format`       | Format with Prettier       |
| `npm run test`         | Run unit tests (Vitest)    |
| `npm run test:watch`   | Run tests in watch mode    |
| `npm run test:e2e`     | Run E2E tests (Playwright) |
| `npm run test:e2e:ui`  | Run UI E2E tests           |
| `npm run test:e2e:api` | Run API E2E tests          |
| `npm run db:migrate`   | Apply database migrations  |
| `npm run db:seed`      | Seed database              |
| `npm run db:seed:demo` | Seed with demo data        |
| `npm run db:reset`     | Drop, migrate, and reseed  |

## Docker Deployment

DueNoted supports Docker deployment with SQLite, PostgreSQL, or MySQL databases.

Release images are built by GitHub Actions and published to GHCR. To release, create a GitHub release
with the tag `vX.Y.Z` (matching the `version` in `package.json`). The `Release DueNoted image` workflow
then pushes `ghcr.io/biggora/duenoted:vX.Y.Z`, and also `:latest` when the release is not a prerelease.

### Quick Start (SQLite)

```bash
docker compose up --build
```

### PostgreSQL

```bash
docker compose -f docker-compose.postgres.yml --profile postgres up --build
```

### MySQL

```bash
docker compose -f docker-compose.mysql.yml --profile mysql up --build
```

### Services

| Service  | Description                                                 |
| -------- | ----------------------------------------------------------- |
| duenoted | Next.js application (port 3000)                             |
| cron     | Scheduled task runner (reminders, billing, document expiry) |
| postgres | PostgreSQL 16 (optional, profile: postgres/mysql)           |
| mysql    | MySQL 8 (optional, profile: mysql)                          |

### Environment Variables for Docker

| Variable       | Required | Default                 | Description                           |
| -------------- | -------- | ----------------------- | ------------------------------------- |
| `JWT_SECRET`   | Yes      | -                       | Secret for JWT signing                |
| `JWT_ISSUER`   | No       | `duenoted`              | JWT issuer claim                      |
| `JWT_AUDIENCE` | No       | `duenoted-api`          | JWT audience claim                    |
| `CRON_SECRET`  | Yes      | -                       | Secret for cron endpoints             |
| `DB_TYPE`      | No       | `sqlite`                | Database type (sqlite/postgres/mysql) |
| `DATABASE_URL` | No       | `file:./data/noteme.db` | Database connection string            |

### Volumes

- `./data:/app/data` - SQLite database directory
- `app_logs:/app/logs` - Application logs

### Access

- **Application**: http://localhost:3000
- **API Documentation**: http://localhost:3000/docs
- **Health Check**: http://localhost:3000/api/health

## Project Structure

```
duenoted/
├── src/
│   ├── app/                    # Next.js App Router pages
│   │   ├── (auth)/            # Authentication routes
│   │   ├── (dashboard)/       # Main app interface
│   │   ├── api/               # API routes
│   │   └── docs/              # API documentation
│   ├── components/            # React components
│   │   ├── admin/             # Admin components
│   │   ├── auth/              # Auth components
│   │   ├── dashboard/         # Dashboard widgets
│   │   ├── forms/             # Form components
│   │   ├── layout/            # Layout components
│   │   ├── shared/            # Shared components
│   │   └── ui/                # UI primitives
│   ├── config/                # Configuration objects
│   ├── entities/              # MikroORM entities
│   ├── hooks/                 # Custom React hooks
│   ├── lib/                   # Utilities and core logic
│   │   ├── jwt.ts             # JWT with enhanced security
│   │   ├── audit-logger.ts    # Audit logging
│   │   ├── services/          # Service layer
│   │   └── ...
│   ├── providers/             # React context providers
│   ├── seeders/               # Database seeders
│   ├── store/                 # Zustand state management stores
│   └── types/                 # TypeScript types
├── data/                      # SQLite database
├── migrations/                # Database migrations
├── e2e/                       # Playwright E2E tests
├── Dockerfile                 # Multi-stage Docker build
├── docker-compose.yml         # SQLite configuration
├── docker-compose.postgres.yml # PostgreSQL configuration
└── docker-compose.mysql.yml  # MySQL configuration
```

## Security Features

### Enhanced JWT Implementation

All newly issued JWT tokens include:

- **`iss` (issuer)**: Token issuer validation (configurable via `JWT_ISSUER` env var, default: `duenoted`)
- **`aud` (audience)**: Token audience validation (configurable via `JWT_AUDIENCE` env var, default: `duenoted-api`)
- **`sub` (subject)**: User ID as subject
- **`jti` (JWT ID)**: Unique token identifier for potential revocation
- **`typ` (type)**: Header set to "JWT"
- **Algorithm restriction**: Only HS256 accepted

### Backward Compatibility

Existing user tokens without these claims continue to work. The system automatically detects token type and applies appropriate validation.

### Additional Security

- **Short-lived access tokens**: 15 minute expiration
- **Refresh token rotation**: Enhanced security with reuse detection
- **Password hashing**: bcrypt with cost factor 10
- **Rate limiting**: API endpoint protection via middleware
- **Input validation**: Zod schema validation
- **Audit logging**: Comprehensive logging for admin and security events
- **CSRF protection**: Next.js built-in mechanisms
- **SQL injection protection**: MikroORM parameterized queries

## Documentation

API Documentation is available at `/docs` when running the application (Swagger UI).

API keys (created in Settings > API Keys) work for both the REST API and the MCP server. Send the key in the `x-api-key` header. The machine-readable OpenAPI spec is at `/api/docs`. See [docs/MCP_SERVER.md](docs/MCP_SERVER.md) for MCP tools and key permissions.

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) for details.

## License

MIT

## Support

For issues and questions, please open an issue on GitHub.
