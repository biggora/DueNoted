# NoteMe

**NoteMe** is a self-hosted personal management application designed to help you track subscriptions, documents, and reminders. It features a modern dashboard, authentication system, and administrative tools.

## Features

- **Subscription Management**: Track recurring payments, billing cycles, and costs.
- **Document Management**: Monitor expiry dates for passports, visas, insurance, and more.
- **Reminders**: Customizable alerts via in-app notifications and email (SMTP).
- **Dashboard**: Visual overview of upcoming events and spending.
- **Self-Hosted**: Your data stays with you. SQLite database.
- **Modern UI**: built with Next.js, Tailwind CSS, and ShadCN UI.

## Tech Stack

- **Framework**: Next.js 16+ (App Router)
- **Language**: TypeScript
- **Database**: SQLite (via MikroORM)
- **Styling**: Tailwind CSS v4
- **UI**: ShadCN UI

## Getting Started

### Prerequisites

- Node.js 20+
- npm

### Installation

1.  **Clone the repository:**

    ```bash
    git clone https://github.com/yourusername/note-me.git
    cd note-me
    ```

2.  **Install dependencies:**

    ```bash
    npm install
    ```

3.  **Environment Setup:**
    Date `.env.example` to `.env`:

    ```bash
    cp .env.example .env
    ```

    Update `.env` with your secure keys.

4.  **Database Setup:**
    Run migrations and seed data:

    ```bash
    npx mikro-orm migration:up
    npx mikro-orm seeder:run
    ```

5.  **Run Development Server:**
    ```bash
    npm run dev
    ```
    Open [http://localhost:3000](http://localhost:3000).

## Docker Deployment

1.  **Build and Run:**
    ```bash
    docker-compose up -d --build
    ```
    Access at http://localhost:3000

## Documentation

API Documentation is available at `/docs` when running the application.

## License

MIT
