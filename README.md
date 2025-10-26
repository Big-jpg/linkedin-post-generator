# LinkedIn Post Generator

Transform GitHub repositories into professional LinkedIn posts using AI. This application analyzes your code, generates insights, and creates publish-ready content with automatic PII redaction, commit visualizations, and AI-generated images.

## Features

- **GitHub Repository Analysis**: Clone and analyze any public GitHub repository
- **Multi-Layer PII Redaction**: Regex patterns, dictionary replacements, and AI semantic analysis
- **AI-Powered Post Generation**: Three variants (short, long, thread/carousel)
- **LinkedIn Polish**: Automatic formatting optimization with hashtags and engagement hooks
- **Commit Graph Visualization**: Visual timeline of development history
- **AI-Generated Images**: Title images and technical diagrams
- **Provenance Tracking**: Cryptographic verification of source material
- **User Authentication**: Secure OAuth-based authentication
- **Job Queue System**: Track and manage multiple generation jobs

## Tech Stack

- **Frontend**: React 19 + Vite + Tailwind CSS 4
- **Backend**: Express 4 + tRPC 11
- **Database**: PostgreSQL (Neon) via Drizzle ORM
- **Storage**: Vercel Blob
- **AI**: OpenAI GPT-4 for content generation and DALL-E for images
- **Authentication**: OAuth 2.0

## Prerequisites

- Node.js 18+ and pnpm
- PostgreSQL database (Neon recommended)
- OpenAI API key
- Vercel account (for Blob storage)
- GitHub CLI (optional, for deployment)

## Quick Start

### 1. Clone the Repository

```bash
git clone https://github.com/yourusername/linkedin-post-generator.git
cd linkedin-post-generator
```

### 2. Install Dependencies

```bash
pnpm install
```

### 3. Set Up Environment Variables

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

Required environment variables:

```env
# Database (Neon PostgreSQL)
DATABASE_URL=postgresql://user:password@host/database?sslmode=require

# Vercel Blob Storage
BLOB_READ_WRITE_TOKEN=vercel_blob_rw_xxxxxxxxxxxxx

# OpenAI API
OPENAI_API_KEY=sk-xxxxxxxxxxxxx

# JWT Secret
JWT_SECRET=your-random-secret-key

# App Configuration
VITE_APP_TITLE=LinkedIn Post Generator
VITE_APP_LOGO=https://your-logo-url.com/logo.png
```

### 4. Set Up Database

Create a PostgreSQL database on [Neon](https://neon.tech) and run migrations:

```bash
pnpm db:push
```

### 5. Run Development Server

```bash
pnpm dev
```

The app will be available at `http://localhost:3000`

## Deployment to Vercel

### Option 1: Vercel CLI

```bash
# Install Vercel CLI
pnpm add -g vercel

# Deploy
vercel
```

### Option 2: GitHub Integration

1. Push your code to GitHub
2. Import the repository in [Vercel Dashboard](https://vercel.com/new)
3. Configure environment variables in Vercel project settings
4. Deploy

### Environment Variables on Vercel

Add these in your Vercel project settings:

1. **DATABASE_URL**: Your Neon PostgreSQL connection string
2. **BLOB_READ_WRITE_TOKEN**: Vercel Blob token (auto-generated when you enable Blob storage)
3. **OPENAI_API_KEY**: Your OpenAI API key
4. **JWT_SECRET**: Random secret for session signing
5. **VITE_APP_TITLE**: Your app title
6. **VITE_APP_LOGO**: Your app logo URL

### Enable Vercel Blob Storage

1. Go to your Vercel project → Storage
2. Create a new Blob store
3. The `BLOB_READ_WRITE_TOKEN` will be automatically added to your environment

## Database Setup (Neon)

1. Create a free account at [neon.tech](https://neon.tech)
2. Create a new project
3. Copy the connection string (it should start with `postgresql://`)
4. Add it to your `.env` as `DATABASE_URL`
5. Run `pnpm db:push` to create tables

## Usage

1. **Create a Job**: Enter a GitHub repository URL and configure options
2. **Processing**: The system will:
   - Clone the repository
   - Extract file tree, commits, and README
   - Redact PII and sensitive information
   - Generate commit graph visualization
   - Create AI-powered post variants
   - Generate title and technical images
   - Polish posts for LinkedIn
3. **View Results**: Browse generated posts, toggle between original and polished versions
4. **Copy & Share**: Copy posts to clipboard or download as markdown

## Project Structure

```
├── client/                 # React frontend
│   ├── src/
│   │   ├── pages/         # Page components
│   │   ├── components/    # Reusable UI components
│   │   └── lib/           # tRPC client setup
├── server/                # Express backend
│   ├── routers.ts         # tRPC API routes
│   ├── db.ts              # Database queries
│   ├── snapshot.ts        # GitHub repo analysis
│   ├── redaction.ts       # PII redaction pipeline
│   ├── postgen.ts         # AI post generation
│   ├── linkedinPolish.ts  # LinkedIn formatting
│   ├── commitGraph.ts     # Commit visualization
│   ├── imageGen.ts        # AI image generation
│   └── jobProcessor.ts    # Job orchestration
├── drizzle/               # Database schema & migrations
│   └── schema.ts
└── storage/               # Vercel Blob integration
```

## API Endpoints

The application uses tRPC for type-safe API calls:

- `jobs.create`: Create a new post generation job
- `jobs.list`: Get user's jobs
- `jobs.get`: Get job details
- `jobs.posts`: Get generated posts for a job
- `jobs.images`: Get generated images for a job
- `jobs.provenance`: Get cryptographic provenance data

## Development

### Run Tests

```bash
pnpm test
```

### Type Checking

```bash
pnpm typecheck
```

### Database Migrations

```bash
# Generate migration
pnpm db:generate

# Apply migration
pnpm db:push
```

## Customization

### Redaction Rules

Edit `server/redact.rules.ts` to customize PII detection patterns:

```typescript
export const REDACTION_RULES = {
  patterns: [
    { name: 'email', regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g },
    // Add your patterns
  ],
  dictionary: {
    'CompanyName': 'COMPANY_A',
    // Add your replacements
  }
};
```

### Post Templates

Edit `server/prompts.ts` to customize post generation prompts and templates.

## Troubleshooting

### Database Connection Issues

- Ensure your Neon database allows connections from Vercel's IP ranges
- Check that SSL mode is enabled in your connection string

### Blob Storage Issues

- Verify `BLOB_READ_WRITE_TOKEN` is set correctly
- Ensure Vercel Blob storage is enabled for your project

### OpenAI API Errors

- Check your API key is valid and has sufficient credits
- Verify you have access to GPT-4 and DALL-E models

## License

MIT

## Contributing

Contributions are welcome! Please open an issue or submit a pull request.

## Support

For issues and questions, please open a GitHub issue.

