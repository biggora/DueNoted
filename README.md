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
- **Self-Hosted**: Your data stays with you - SQLite database.
- **Modern UI**: Built with Next.js, Tailwind CSS v4, and Radix UI.
- **Security**: JWT authentication with refresh token rotation, audit logging, rate limiting.
- **Internationalization**: Multi-language support.
- **API Documentation**: Interactive Swagger documentation at `/docs`.
- **Testing**: Vitest unit tests and Playwright E2E tests.

## Tech Stack

- **Framework**: Next.js 16.1 (App Router) with React 19.2
- **Language**: TypeScript 5
- **Database**: SQLite (via MikroORM 6.6)
- **Styling**: Tailwind CSS v4
- **UI Components**: Radix UI primitives
- **Authentication**: JWT (jose), refresh token rotation, bcrypt
- **Form Handling**: React Hook Form + Zod
- **Visualization**: Recharts
- **Scheduling**: node-cron
- **Utilities**: dnd-kit (drag-and-drop), csv-parse, uuid, date-fns
- **Testing**: Vitest (unit), Playwright (E2E)
- **Email**: Nodemailer with configurable SMTP
- **Logging**: Pino structured logging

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
| `npm run cron:job`     | Cron job runner            |
| `npm run cron:worker`  | Cron scheduler             |

## Docker Deployment

To deploy the application using Docker, use the included `docker-compose.yml` file. This sets up two services:

1.  **app**: The main Next.js application.
2.  **cron**: A lightweight sidecar service that periodically triggers the application's cron endpoint.

### Configuration (`docker-compose.yml`)

```yaml
version: '3.8'
services:
  app:
    build:
      context: .
      dockerfile: Dockerfile
      args:
        - JWT_SECRET=${JWT_SECRET}
    container_name: duenoted
    ports:
      - '3000:3000'
    volumes:
      - ./data:/app/data # Persist SQLite database
    env_file:
      - .env
    environment:
      - DATABASE_URL=file:/app/data/duenoted.db

  cron:
    image: curlimages/curl
    container_name: duenoted_cron
    restart: always
    depends_on:
      - app
    env_file:
      - .env
    entrypoint: >
      /bin/sh -c "
      echo 'Starting cron job looper...';
      while true; do
        echo 'Triggering cron check...';
        curl -fsS -X POST http://app:3000/api/cron/check-reminders -H \"x-cron-secret: $$CRON_SECRET\" && echo ' Success' || echo ' Failed';
        sleep 600;
      done
      "
```

### Instructions

1.  **Prepare Environment**: Ensure your `.env` file is configured (specifically `JWT_SECRET` and `CRON_SECRET`).
2.  **Build and Run**:

    ```bash
    docker-compose up -d --build
    ```

3.  **Access**: Open [http://localhost:3000](http://localhost:3000). The cron job will run automatically in the background every 10 minutes.

## Documentation

API Documentation is available at `/docs` when running the application (Swagger UI).

## Project Structure

```
note-me/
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
│   ├── providers/             # React context providers
│   ├── seeders/               # Database seeders
│   └── types/                 # TypeScript types
├── data/                      # SQLite database
├── migrations/                # Database migrations
├── e2e/                       # Playwright E2E tests
├── tests/                     # Unit tests
└── scripts/                   # Scripts for development and debugging
```

## Security Features

- **JWT Authentication**: Short-lived tokens (15min) with refresh token rotation
- **Password Hashing**: bcrypt with cost factor 10
- **Rate Limiting**: API endpoint protection via middleware
- **Input Validation**: Zod schema validation
- **Audit Logging**: Comprehensive logging for admin and security events
- **CSRF Protection**: Next.js built-in mechanisms
- **SQL Injection Protection**: MikroORM parameterized queries

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) for details.

## License

MIT

## Support

For issues and questions, please open an issue on GitHub.
