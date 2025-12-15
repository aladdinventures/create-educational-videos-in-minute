# AI Video Generator - Create Educational Videos in Minutes

**Transform any topic into engaging 2D animated educational videos with natural voice-over in minutes, not hours.** Perfect for educators, content creators, and marketers who want to produce professional YouTube-ready videos without technical expertise.

---

## 🎯 Overview

AI Video Generator is an end-to-end automated platform that takes a simple topic description and produces a complete educational video with:

- **AI-generated scripts** tailored to your content style
- **Natural text-to-speech** audio narration (espeak-ng with future ElevenLabs support)
- **2D animated thumbnails** and visual assets
- **Professional video rendering** using FFmpeg
- **Step-by-step wizard interface** for easy customization

The platform is built with **React 19**, **tRPC 11**, **Express 4**, and **Drizzle ORM**, providing a modern full-stack TypeScript experience with end-to-end type safety.

---

## ✨ Key Features

### Content Generation
- **Automated Script Writing**: LLM-powered script generation based on topic and duration
- **Editable Scripts**: Review and modify AI-generated content before proceeding
- **Multiple Content Styles**: Educational, entertaining, professional, or casual tones
- **Flexible Duration**: Create videos from 1 to 30 minutes

### Audio Production
- **Text-to-Speech Integration**: espeak-ng for fast, free audio generation
- **Accurate Duration Tracking**: FFprobe-based duration detection
- **Audio Preview**: Listen before finalizing
- **Download Options**: Export audio files separately

### Visual Design
- **AI Scene Descriptions**: Automatic scene breakdown with visual suggestions
- **2D Flat Design**: YouTube-style thumbnails with icons and text
- **Custom Branding**: Configurable colors and logo placement
- **Thumbnail Preview**: Review visuals before rendering

### Video Rendering
- **FFmpeg Integration**: Professional MP4 output with H.264 encoding
- **Static Image + Audio**: MVP implementation with thumbnail overlay
- **S3 Storage**: Automatic cloud upload and CDN delivery
- **Download & Share**: Direct video download and playback

### User Experience
- **Wizard-Based Workflow**: Clear 5-step process (Script → Audio → Visuals → Render → Download)
- **Real-time Progress**: Live status updates during generation
- **Project Management**: Dashboard with all video projects
- **Authentication**: Manus OAuth integration

---

## 🏗️ Architecture

### Technology Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend** | React 19 + Vite | Modern UI with fast HMR |
| **Styling** | Tailwind CSS 4 + shadcn/ui | Utility-first design system |
| **API** | tRPC 11 + Superjson | Type-safe RPC with Date serialization |
| **Backend** | Express 4 + Node.js 22 | Server runtime and HTTP handling |
| **Database** | MySQL/TiDB + Drizzle ORM | Relational data with type-safe queries |
| **Storage** | S3-compatible | Audio, images, and video files |
| **Video Processing** | FFmpeg 4.4 | Video composition and encoding |
| **Audio** | espeak-ng | Text-to-speech synthesis |
| **AI** | LLM (Manus Forge API) | Script and scene generation |

### Project Structure

```
├── client/                 # React frontend
│   ├── src/
│   │   ├── pages/         # Page components (Home, Dashboard, VideoWizard)
│   │   ├── components/    # Reusable UI components (shadcn/ui)
│   │   ├── lib/trpc.ts    # tRPC client configuration
│   │   └── App.tsx        # Routes and layout
│   └── public/            # Static assets
├── server/                # Express backend
│   ├── routers.ts         # tRPC procedures (API endpoints)
│   ├── db.ts              # Database query helpers
│   ├── services/          # Business logic
│   │   ├── contentGenerator.ts    # Script and scene generation
│   │   ├── audioGenerator.ts      # Text-to-speech
│   │   ├── visualGenerator.ts     # Thumbnail creation
│   │   ├── videoComposer.ts       # FFmpeg video rendering
│   │   └── wizardSteps.ts         # Wizard state management
│   └── _core/             # Framework (OAuth, context, LLM, storage)
├── drizzle/               # Database schema and migrations
│   └── schema.ts          # Table definitions
├── storage/               # S3 storage helpers
└── shared/                # Shared types and constants
```

---

## 🚀 Getting Started

### Prerequisites

Ensure the following are installed on your system:

- **Node.js** 22.x or later
- **pnpm** 9.x or later
- **FFmpeg** 4.4 or later
- **espeak-ng** (for text-to-speech)
- **ImageMagick** (optional, for text overlays)
- **MySQL** or **TiDB** database

#### Install System Dependencies (Ubuntu/Debian)

```bash
sudo apt-get update
sudo apt-get install -y ffmpeg espeak-ng imagemagick
```

#### Install System Dependencies (macOS)

```bash
brew install ffmpeg espeak imagemagick
```

### Installation

1. **Clone the repository**

```bash
git clone https://github.com/aladdinventures/create-educational-videos-in-minute.git
cd create-educational-videos-in-minute
```

2. **Install Node.js dependencies**

```bash
pnpm install
```

3. **Set up environment variables**

Create a `.env` file in the project root with the following variables:

```env
# Database
DATABASE_URL=mysql://user:password@localhost:3306/ai_video_generator

# Authentication
JWT_SECRET=your-jwt-secret-key
OAUTH_SERVER_URL=https://api.manus.im
VITE_OAUTH_PORTAL_URL=https://login.manus.im
VITE_APP_ID=your-app-id
OWNER_OPEN_ID=your-owner-open-id
OWNER_NAME=Your Name

# AI Services
BUILT_IN_FORGE_API_URL=https://forge-api.manus.im
BUILT_IN_FORGE_API_KEY=your-forge-api-key
VITE_FRONTEND_FORGE_API_KEY=your-frontend-api-key
VITE_FRONTEND_FORGE_API_URL=https://forge-api.manus.im

# Storage (S3-compatible)
# S3 credentials are typically injected by the platform
# For local development, configure your S3 provider

# Analytics (optional)
VITE_ANALYTICS_ENDPOINT=https://analytics.example.com
VITE_ANALYTICS_WEBSITE_ID=your-website-id

# App Branding
VITE_APP_TITLE=AI Video Generator
VITE_APP_LOGO=/logo.svg
```

4. **Initialize the database**

```bash
pnpm db:push
```

This command generates and applies database migrations based on `drizzle/schema.ts`.

5. **Start the development server**

```bash
pnpm dev
```

The application will be available at `http://localhost:3000`.

---

## 🛠️ Development Guide

### Project Commands

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start development server with hot reload |
| `pnpm build` | Build for production |
| `pnpm preview` | Preview production build locally |
| `pnpm db:push` | Push schema changes to database |
| `pnpm db:studio` | Open Drizzle Studio (database GUI) |
| `pnpm test` | Run Vitest unit tests |
| `pnpm lint` | Run ESLint |
| `pnpm typecheck` | Run TypeScript type checking |

### Development Workflow

The application follows a **wizard-based architecture** where each step is managed by the `wizardSteps.ts` service. The typical development flow for adding a new feature is:

1. **Update database schema** in `drizzle/schema.ts`
2. **Run migrations** with `pnpm db:push`
3. **Add database helpers** in `server/db.ts`
4. **Create or extend tRPC procedures** in `server/routers.ts`
5. **Build UI components** in `client/src/pages/` using shadcn/ui
6. **Wire up tRPC hooks** (`trpc.*.useQuery` / `useMutation`)
7. **Write tests** in `server/*.test.ts`

### Adding New Features

#### Example: Adding a New Wizard Step

1. **Update the schema** (`drizzle/schema.ts`):

```typescript
export const videoProjects = mysqlTable("video_projects", {
  // ... existing fields
  newStepData: text("new_step_data"),
});
```

2. **Create a service function** (`server/services/wizardSteps.ts`):

```typescript
export async function processNewStep(projectId: number): Promise<StepResult> {
  const project = await getVideoProjectById(projectId);
  // ... processing logic
  await updateVideoProject(projectId, {
    currentStep: "new_step_review",
    newStepData: result
  });
  return result;
}
```

3. **Add a tRPC procedure** (`server/routers.ts`):

```typescript
wizard: router({
  // ... existing procedures
  processNewStep: protectedProcedure
    .input(z.object({ projectId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      return processNewStep(input.projectId);
    }),
}),
```

4. **Build the UI** (`client/src/pages/VideoWizard.tsx`):

```typescript
const processStepMutation = trpc.wizard.processNewStep.useMutation({
  onSuccess: () => {
    toast.success("Step completed!");
    refetch();
  },
});
```

### Testing

The project uses **Vitest** for unit testing. Tests are colocated with server code in `server/*.test.ts`.

**Run tests:**

```bash
pnpm test
```

**Example test** (`server/auth.logout.test.ts`):

```typescript
import { describe, it, expect } from "vitest";
import { trpc } from "./test-utils";

describe("Auth Logout", () => {
  it("should clear session cookie", async () => {
    const result = await trpc.auth.logout.mutate();
    expect(result.success).toBe(true);
  });
});
```

### Database Management

The project uses **Drizzle ORM** for type-safe database operations.

**View database schema:**

```bash
pnpm db:studio
```

This opens a web-based GUI at `https://local.drizzle.studio` for browsing and editing data.

**Generate migrations:**

```bash
pnpm db:push
```

This command compares your schema with the database and applies changes automatically.

### Video Processing Pipeline

The video generation pipeline consists of five sequential steps:

1. **Script Generation** (`contentGenerator.ts`): LLM generates educational script
2. **Audio Generation** (`audioGenerator.ts`): espeak-ng converts script to MP3
3. **Visual Generation** (`visualGenerator.ts`): AI creates scene descriptions and thumbnail
4. **Video Rendering** (`videoComposer.ts`): FFmpeg combines audio + thumbnail into MP4
5. **Completion**: Video URL is saved and ready for download

Each step updates the `currentStep` and `progress` fields in the database, enabling real-time UI updates via tRPC subscriptions (polling every 3 seconds).

---

## 🎨 Customization

### Branding

Update the following environment variables:

```env
VITE_APP_TITLE=Your App Name
VITE_APP_LOGO=/path/to/logo.svg
```

### Content Styles

Modify the `contentStyle` enum in `drizzle/schema.ts` to add new styles:

```typescript
export const contentStyleEnum = mysqlEnum("content_style", [
  "educational",
  "entertaining",
  "professional",
  "casual",
  "your_new_style" // Add here
]);
```

### Visual Themes

Edit `client/src/index.css` to customize colors, fonts, and design tokens:

```css
@layer base {
  :root {
    --background: 0 0% 100%;
    --foreground: 222.2 84% 4.9%;
    --primary: 45 100% 51%; /* Change primary color */
    /* ... other tokens */
  }
}
```

---

## 🔧 Troubleshooting

### Common Issues

**Issue: FFmpeg not found**

```
Error: FFmpeg failed to create video
```

**Solution:** Install FFmpeg and ensure it's in your PATH:

```bash
which ffmpeg  # Should return /usr/bin/ffmpeg or similar
```

**Issue: espeak-ng not generating audio**

```
Error: espeak-ng command not found
```

**Solution:** Install espeak-ng:

```bash
sudo apt-get install espeak-ng  # Ubuntu/Debian
brew install espeak             # macOS
```

**Issue: Database connection failed**

```
Error: connect ECONNREFUSED 127.0.0.1:3306
```

**Solution:** Verify your `DATABASE_URL` in `.env` and ensure MySQL/TiDB is running:

```bash
mysql -u user -p -h localhost
```

**Issue: S3 upload failed**

```
Error: Failed to upload to S3
```

**Solution:** Check your S3 credentials and ensure the `storagePut` function in `server/storage.ts` is configured correctly.

---

## 📦 Deployment

### Production Build

1. **Build the application:**

```bash
pnpm build
```

This generates optimized client and server bundles.

2. **Set production environment variables** in your hosting platform (Vercel, Railway, Render, etc.)

3. **Run database migrations:**

```bash
pnpm db:push
```

4. **Start the production server:**

```bash
pnpm start
```

### Recommended Hosting

- **Frontend + Backend**: [Manus](https://manus.im) (built-in hosting with custom domains)
- **Alternative**: Railway, Render, Fly.io
- **Database**: TiDB Cloud, PlanetScale, AWS RDS
- **Storage**: AWS S3, Cloudflare R2, DigitalOcean Spaces

---

## 🤝 Contributing

Contributions are welcome! Please follow these guidelines:

1. **Fork the repository** and create a new branch
2. **Make your changes** with clear commit messages
3. **Write tests** for new features
4. **Run linting and type checking**: `pnpm lint && pnpm typecheck`
5. **Submit a pull request** with a detailed description

---

## 📄 License

This project is licensed under the **MIT License**. See the [LICENSE](LICENSE) file for details.

---

## 🙏 Acknowledgments

- **Manus Platform** for OAuth, storage, and LLM APIs
- **shadcn/ui** for beautiful React components
- **tRPC** for type-safe API development
- **FFmpeg** for video processing
- **espeak-ng** for text-to-speech

---

## 📧 Support

For questions or issues, please:

- Open an issue on [GitHub](https://github.com/aladdinventures/create-educational-videos-in-minute/issues)
- Contact the maintainer: [Saeed Alaediny](mailto:saeed@aladdinventures.com)

---

**Built with ❤️ by the Aladdin Ventures team**
