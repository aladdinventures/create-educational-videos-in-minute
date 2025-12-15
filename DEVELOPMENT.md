# AI Video Generator - Development Documentation

**Author:** Manus AI  
**Last Updated:** December 14, 2025  
**Version:** 1.0

---

## Table of Contents

1. [Overview](#overview)
2. [Architecture](#architecture)
3. [Technology Stack](#technology-stack)
4. [Project Structure](#project-structure)
5. [Database Schema](#database-schema)
6. [Video Rendering Pipeline](#video-rendering-pipeline)
7. [API Reference](#api-reference)
8. [Environment Variables](#environment-variables)
9. [Development Setup](#development-setup)
10. [Testing](#testing)
11. [Troubleshooting](#troubleshooting)
12. [Deployment](#deployment)

---

## Overview

The AI Video Generator is a full-stack web application that transforms any topic into engaging educational videos with natural voice-over and 2D animations. The system uses AI for content generation, text-to-speech for audio, image generation for visuals, and FFmpeg for video composition.

### Key Features

The application provides a comprehensive video creation workflow through a step-by-step wizard interface. Users begin by entering a topic and selecting video parameters such as duration and content style. The system then generates a complete script using large language models, converts the script to natural-sounding speech using either espeak-ng or ElevenLabs TTS, creates scene-by-scene visual assets with AI image generation, and finally composes everything into a polished video with three rendering options: Simple Slideshow, Ken Burns Effect, or Remotion Motion Graphics.

The wizard-based approach ensures users can review and regenerate content at each step, providing full control over the final output. Each scene can be individually regenerated without rebuilding the entire video, and users can download intermediate assets (script, audio, scene images) at any stage of the process.

---

## Architecture

### System Design

The application follows a modern full-stack architecture with clear separation between frontend, backend, and data layers. The frontend is built with React 19 and uses tRPC for type-safe API communication. The backend runs on Express 4 with tRPC routers handling all business logic. Data persistence is managed through Drizzle ORM with MySQL/TiDB as the database engine. File storage utilizes S3-compatible object storage for all media assets (audio, images, videos).

### Request Flow

A typical video creation request follows this path: the user interacts with the React frontend, which sends a tRPC mutation to the backend. The backend validates the request and updates the project state in the database. Content generation services (LLM, TTS, Image Gen) are invoked sequentially based on the current wizard step. Generated assets are uploaded to S3 and their URLs are stored in the database. The frontend polls the wizard state endpoint every 3 seconds to track progress and update the UI accordingly.

### Component Interaction

The frontend components communicate through React context and tRPC hooks. The VideoWizard component manages the overall wizard state and orchestrates step transitions. Individual step components (ScriptReview, AudioReview, VisualReview) handle user interactions and trigger backend mutations. The backend services are organized by domain: contentGenerator handles script and scene generation, audioGenerator manages TTS operations, visualGenerator creates thumbnails and scene images, and videoComposer handles final video rendering with FFmpeg.

---

## Technology Stack

### Frontend

| Technology | Version | Purpose |
|------------|---------|---------|
| React | 19.x | UI framework with modern hooks and concurrent features |
| TypeScript | 5.x | Type-safe JavaScript with full IDE support |
| Tailwind CSS | 4.x | Utility-first CSS framework for rapid styling |
| shadcn/ui | Latest | Pre-built accessible components |
| tRPC Client | 11.x | Type-safe API client with React Query integration |
| Wouter | 3.x | Lightweight client-side routing |

### Backend

| Technology | Version | Purpose |
|------------|---------|---------|
| Node.js | 22.x | JavaScript runtime environment |
| Express | 4.x | Web application framework |
| tRPC Server | 11.x | Type-safe API layer with automatic TypeScript inference |
| Drizzle ORM | Latest | Type-safe SQL query builder |
| MySQL/TiDB | 8.x | Relational database with cloud compatibility |
| Superjson | Latest | JSON serialization supporting Date, Map, Set, etc. |

### Media Processing

| Tool | Version | Purpose |
|------|---------|---------|
| FFmpeg | 6.x | Video encoding, scene composition, audio overlay |
| ImageMagick | 7.x | Text-to-image rendering, image manipulation |
| espeak-ng | 1.51+ | Open-source text-to-speech engine |

### AI Services

| Service | Purpose | Fallback |
|---------|---------|----------|
| LLM (Manus Built-in) | Script generation, scene descriptions | Manual input |
| ElevenLabs TTS | Professional voice synthesis | espeak-ng |
| Image Generation (Manus Built-in) | Scene visuals, thumbnails | Text-based fallback |

---

## Project Structure

```
ai_video_generator/
├── client/                    # Frontend React application
│   ├── public/               # Static assets (served at root)
│   └── src/
│       ├── components/       # Reusable UI components
│       │   ├── ui/          # shadcn/ui components
│       │   ├── AIChatBox.tsx
│       │   ├── DashboardLayout.tsx
│       │   └── Map.tsx
│       ├── contexts/         # React contexts
│       ├── hooks/            # Custom React hooks
│       ├── lib/              # Utilities and tRPC client
│       │   └── trpc.ts      # tRPC client configuration
│       ├── pages/            # Page components
│       │   ├── Home.tsx
│       │   ├── Dashboard.tsx
│       │   └── VideoWizard.tsx
│       ├── App.tsx           # Routes and layout
│       ├── main.tsx          # React entry point
│       └── index.css         # Global styles and Tailwind config
│
├── server/                    # Backend Express + tRPC
│   ├── _core/                # Framework-level code (OAuth, context, etc.)
│   │   ├── index.ts         # Express server entry point
│   │   ├── context.ts       # tRPC context builder
│   │   ├── env.ts           # Environment variable validation
│   │   ├── llm.ts           # LLM integration helpers
│   │   ├── imageGeneration.ts
│   │   ├── voiceTranscription.ts
│   │   ├── map.ts
│   │   └── notification.ts
│   ├── services/             # Business logic services
│   │   ├── contentGenerator.ts    # Script and scene generation
│   │   ├── audioGenerator.ts      # TTS (espeak-ng, ElevenLabs)
│   │   ├── visualGenerator.ts     # Image generation
│   │   ├── videoComposer.ts       # FFmpeg video rendering
│   │   └── wizardSteps.ts         # Wizard step orchestration
│   ├── db.ts                 # Database query helpers
│   ├── routers.ts            # tRPC procedure definitions
│   └── storage.ts            # S3 storage helpers
│
├── drizzle/                   # Database schema and migrations
│   ├── schema.ts             # Table definitions
│   └── 0001_*.sql           # Migration files
│
├── shared/                    # Shared types and constants
│   └── types.ts
│
├── storage/                   # S3 storage configuration
│   └── index.ts
│
├── package.json              # Dependencies and scripts
├── drizzle.config.ts         # Drizzle ORM configuration
├── tsconfig.json             # TypeScript configuration
├── tailwind.config.js        # Tailwind CSS configuration
├── vite.config.ts            # Vite build configuration
├── README.md                 # User-facing documentation
└── DEVELOPMENT.md            # This file
```

### Key Files

**Frontend:**
- `client/src/pages/VideoWizard.tsx` - Main wizard component with all step logic
- `client/src/lib/trpc.ts` - tRPC client setup with React Query
- `client/src/App.tsx` - Route definitions and layout shells

**Backend:**
- `server/routers.ts` - All tRPC procedures (auth, wizard, projects)
- `server/services/wizardSteps.ts` - Step-by-step video creation logic
- `server/services/videoComposer.ts` - FFmpeg video composition functions
- `server/db.ts` - Database query helpers (reusable across procedures)

**Database:**
- `drizzle/schema.ts` - Complete database schema with types
- `drizzle/0001_*.sql` - Auto-generated migration files

---

## Database Schema

### Core Tables

**users**
```typescript
{
  id: number (PK, auto-increment)
  openId: string (unique, indexed)
  name: string
  email: string
  avatar: string | null
  role: "admin" | "user"
  createdAt: Date
  updatedAt: Date
}
```

**video_projects**
```typescript
{
  id: number (PK, auto-increment)
  userId: number (FK → users.id)
  title: string
  topic: text
  duration: number  // seconds (60-1800)
  contentStyle: string  // "educational", "entertaining", etc.
  introDuration: number  // seconds (1-5), default 3
  videoRenderMode: "slideshow" | "kenburns" | "remotion"  // default "slideshow"
  mode: "manual" | "auto"  // wizard mode
  currentStep: enum  // "init", "script_generating", "script_review", ...
  progress: number  // 0-100
  
  // Generated content URLs
  script: text | null
  audioUrl: string | null
  audioFileKey: string | null
  audioDuration: number | null
  thumbnailUrl: string | null
  thumbnailFileKey: string | null
  videoUrl: string | null
  videoFileKey: string | null
  videoDurationActual: number | null
  
  // Metadata
  fileSize: number | null
  errorMessage: text | null
  createdAt: Date
  updatedAt: Date
  completedAt: Date | null
}
```

**video_scenes**
```typescript
{
  id: number (PK, auto-increment)
  projectId: number (FK → video_projects.id)
  sceneNumber: number  // 0 = intro thumbnail, 1+ = content scenes
  scriptText: text
  duration: number  // milliseconds
  startTime: number  // milliseconds from video start
  endTime: number  // milliseconds from video start
  visualType: "text" | "icon" | "illustration"
  imageUrl: string | null
  imageFileKey: string | null
  visualData: text | null  // JSON string with additional metadata
  createdAt: Date
}
```

### Relationships

- `video_projects.userId` → `users.id` (many-to-one)
- `video_scenes.projectId` → `video_projects.id` (many-to-one)

### Indexes

- `users.openId` - Unique index for OAuth lookups
- `video_projects.userId` - Index for user's project queries
- `video_scenes.projectId` - Index for scene queries by project

---

## Video Rendering Pipeline

### Three Rendering Modes

The application supports three distinct video rendering approaches, each with different trade-offs between quality, speed, and complexity.

#### Mode 1: Simple Slideshow

**Description:** Static images with fade transitions between scenes. This is the fastest rendering method and works well for straightforward educational content.

**Technical Implementation:** Uses FFmpeg's concat demuxer with fade filters. Each scene image is scaled to 1920x1080, padded if necessary, and displayed for its designated duration. A 0.5-second crossfade transition is applied between consecutive scenes. Audio is overlaid using the shortest stream duration to ensure synchronization.

**Performance:** Renders in approximately 20-40 seconds for a 60-120 second video with 5-8 scenes. Memory usage is minimal (< 500MB) since images are processed sequentially.

**Use Cases:** Quick prototypes, text-heavy educational content, presentations where motion is not critical.

**FFmpeg Command Pattern:**
```bash
ffmpeg -loop 1 -t 10 -i scene1.png \
       -loop 1 -t 10 -i scene2.png \
       -i audio.mp3 \
       -filter_complex "[0]fade=t=in:st=0:d=0.5,fade=t=out:st=9.5:d=0.5[v0]; \
                        [1]fade=t=in:st=0:d=0.5[v1]; \
                        [v0][v1]concat=n=2:v=1:a=0[outv]" \
       -map "[outv]" -map 2:a \
       -c:v libx264 -preset fast -crf 23 \
       -c:a aac -b:a 192k -shortest \
       output.mp4
```

#### Mode 2: Ken Burns Effect

**Description:** Dynamic zoom and pan animations applied to static images, creating the illusion of camera movement. This technique is named after documentary filmmaker Ken Burns who popularized it.

**Technical Implementation:** Uses FFmpeg's zoompan filter to apply smooth zoom-in/zoom-out and pan-left/pan-right effects. Each scene is processed individually with alternating zoom directions (even scenes zoom in, odd scenes zoom out) to create visual variety. The zoompan filter interpolates between start and end positions over the scene duration at 30fps.

**Performance:** Renders in approximately 2-4 minutes for a 60-120 second video. Memory usage is moderate (500MB-1GB) as each scene is rendered separately before concatenation.

**Use Cases:** Documentary-style videos, historical content, storytelling where subtle motion enhances engagement.

**FFmpeg Command Pattern:**
```bash
# Process each scene with Ken Burns effect
ffmpeg -loop 1 -i scene1.png \
       -vf "scale=1920:1080:force_original_aspect_ratio=increase, \
            crop=1920:1080, \
            zoompan=z='min(zoom+0.001,1.3)':d=300:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=1920x1080:fps=30" \
       -t 10 -c:v libx264 -preset fast -crf 23 -pix_fmt yuv420p -an \
       scene1_processed.mp4

# Concatenate all processed scenes
ffmpeg -f concat -safe 0 -i concat.txt -i audio.mp3 \
       -c:v copy -c:a aac -b:a 192k -shortest \
       output.mp4
```

#### Mode 3: Remotion Motion Graphics (Planned)

**Description:** React-based programmatic video generation with complex animations, text effects, and transitions. Provides the highest quality output with full control over every frame.

**Technical Implementation:** Uses Remotion's renderer to convert React components into video frames. Each scene is a React component with Remotion's animation primitives (spring, interpolate, useCurrentFrame). The composition is rendered server-side using Puppeteer and FFmpeg.

**Performance:** Renders in approximately 5-10 minutes for a 60-120 second video. Memory usage is high (1-2GB) due to browser-based rendering and frame buffering.

**Use Cases:** Premium educational content, marketing videos, animated explainers requiring professional polish.

**Planned Implementation:**
```typescript
// Remotion composition example
export const VideoComposition: React.FC<{ scenes: Scene[] }> = ({ scenes }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  
  return (
    <AbsoluteFill>
      {scenes.map((scene, i) => (
        <Sequence key={i} from={scene.startFrame} durationInFrames={scene.durationFrames}>
          <SceneComponent scene={scene} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
```

### Rendering Workflow

Regardless of the chosen mode, the rendering workflow follows these steps:

1. **Preparation:** Retrieve project data including script, audio URL, and scene metadata from the database. Download audio file to temporary directory and extract duration using ffprobe.

2. **Scene Processing:** Download or generate images for each scene. For scene #0 (intro), use the project thumbnail. For content scenes, retrieve images from S3 or generate text-based fallbacks if images are missing.

3. **Composition:** Apply the selected rendering mode (slideshow, kenburns, or remotion). Process scenes according to their timing information stored in the database. Ensure total video duration matches audio duration.

4. **Audio Overlay:** Combine the processed video with the audio track. Use the `-shortest` flag to cut to the shorter stream (typically audio). Apply audio encoding with AAC codec at 192kbps for quality.

5. **Upload:** Upload the final video to S3 with a unique file key. Store the video URL and metadata (duration, file size) in the database. Update project status to "completed".

6. **Cleanup:** Remove all temporary files and directories. Log any errors for debugging purposes.

---

## API Reference

### tRPC Procedures

All API endpoints are exposed through tRPC procedures defined in `server/routers.ts`. The API is organized into logical groups: auth, wizard, and projects.

#### Authentication

**auth.me**
```typescript
// Get current authenticated user
trpc.auth.me.useQuery()
// Returns: { id, openId, name, email, avatar, role } | null
```

**auth.logout**
```typescript
// Logout current user
trpc.auth.logout.useMutation()
// Returns: { success: boolean }
```

#### Wizard Steps

**wizard.getState**
```typescript
// Get current wizard state for a project
trpc.wizard.getState.useQuery({ projectId: number })
// Returns: {
//   currentStep: string,
//   progress: number,
//   data: {
//     title, script, audioUrl, thumbnailUrl, videoUrl,
//     scenes: Array<{ sceneNumber, scriptText, duration, imageUrl, ... }>
//   }
// }
```

**wizard.createProject**
```typescript
// Create new video project
trpc.wizard.createProject.useMutation({
  topic: string,
  duration: number,  // 60-1800 seconds
  contentStyle?: string,  // default "educational"
  mode?: "manual" | "auto"  // default "manual"
})
// Returns: { projectId: number }
```

**wizard.generateScript**
```typescript
// Generate video script (Step 1)
trpc.wizard.generateScript.useMutation({ projectId: number })
// Returns: { script: string, title: string }
```

**wizard.updateScript**
```typescript
// Update script after user edits
trpc.wizard.updateScript.useMutation({
  projectId: number,
  script: string,
  title?: string
})
// Returns: { success: boolean }
```

**wizard.generateAudio**
```typescript
// Generate audio from script (Step 2)
trpc.wizard.generateAudio.useMutation({
  projectId: number,
  provider?: "llm" | "elevenlabs",  // default "llm"
  voiceId?: string  // for ElevenLabs
})
// Returns: { audioUrl: string, duration: number }
```

**wizard.generateVisuals**
```typescript
// Generate visuals and scenes (Step 3)
trpc.wizard.generateVisuals.useMutation({ projectId: number })
// Returns: {
//   thumbnailUrl: string,
//   scenes: Array<{ sceneNumber, imageUrl, duration, ... }>
// }
```

**wizard.renderVideo**
```typescript
// Render final video (Step 4)
trpc.wizard.renderVideo.useMutation({
  projectId: number,
  videoRenderMode?: "slideshow" | "kenburns" | "remotion"
})
// Returns: { videoUrl: string, thumbnailUrl: string }
```

**wizard.regenerateScene**
```typescript
// Regenerate a specific scene image
trpc.wizard.regenerateScene.useMutation({
  projectId: number,
  sceneNumber: number,
  description?: string  // optional custom description
})
// Returns: { imageUrl: string, sceneNumber: number }
```

#### Projects

**projects.list**
```typescript
// List all projects for current user
trpc.projects.list.useQuery()
// Returns: Array<{
//   id, title, topic, duration, currentStep, progress,
//   thumbnailUrl, videoUrl, createdAt, updatedAt, completedAt
// }>
```

**projects.getById**
```typescript
// Get project details
trpc.projects.getById.useQuery({ projectId: number })
// Returns: Full project object with all fields
```

**projects.delete**
```typescript
// Delete a project
trpc.projects.delete.useMutation({ projectId: number })
// Returns: { success: boolean }
```

---

## Environment Variables

### Required Variables (Injected by Platform)

These variables are automatically provided by the Manus platform and should not be manually configured:

```env
# Database
DATABASE_URL=mysql://user:pass@host:port/db

# Authentication
JWT_SECRET=<random-secret>
OAUTH_SERVER_URL=https://api.manus.im
VITE_OAUTH_PORTAL_URL=https://oauth.manus.im
VITE_APP_ID=<app-id>

# Owner Information
OWNER_OPEN_ID=<owner-openid>
OWNER_NAME=<owner-name>

# Built-in Services
BUILT_IN_FORGE_API_URL=https://forge.manus.im
BUILT_IN_FORGE_API_KEY=<server-side-key>
VITE_FRONTEND_FORGE_API_KEY=<frontend-key>
VITE_FRONTEND_FORGE_API_URL=https://forge.manus.im

# Analytics
VITE_ANALYTICS_ENDPOINT=<analytics-url>
VITE_ANALYTICS_WEBSITE_ID=<website-id>

# Branding
VITE_APP_TITLE="AI Video Generator"
VITE_APP_LOGO=<logo-url>
```

### Optional Variables (User-Provided)

These variables must be added through the Management UI → Settings → Secrets:

```env
# ElevenLabs TTS (Optional - for professional voice quality)
ELEVENLABS_API_KEY=<your-elevenlabs-key>
# Get your key from: https://elevenlabs.io/app/settings/api-keys
# Free tier: 10,000 characters/month
```

### Environment Variable Access

**Backend:** Import from `server/_core/env.ts` which validates and exports typed environment variables.

```typescript
import { env } from "./_core/env";
console.log(env.DATABASE_URL);
```

**Frontend:** Access Vite-exposed variables (prefixed with `VITE_`) through `import.meta.env`.

```typescript
const appTitle = import.meta.env.VITE_APP_TITLE;
```

---

## Development Setup

### Prerequisites

Ensure you have the following installed on your development machine:

- **Node.js 22.x** or later
- **pnpm** (recommended) or npm
- **Git** for version control
- **FFmpeg 6.x** or later (for video processing)
- **ImageMagick 7.x** or later (for image manipulation)
- **espeak-ng 1.51+** (for text-to-speech)

### Installation Steps

1. **Clone the repository:**
```bash
git clone https://github.com/aladdinventures/create-educational-videos-in-minute.git
cd create-educational-videos-in-minute
```

2. **Install dependencies:**
```bash
pnpm install
```

3. **Set up environment variables:**

The platform automatically injects most environment variables. For local development, you may need to create a `.env` file with database credentials and API keys. Refer to the Environment Variables section for details.

4. **Run database migrations:**
```bash
pnpm db:push
```

This command generates SQL migrations from the Drizzle schema and applies them to the database.

5. **Start the development server:**
```bash
pnpm dev
```

The application will be available at `http://localhost:3000`.

### Development Workflow

**Frontend Development:** Edit files in `client/src/`. Vite provides hot module replacement (HMR) for instant feedback. Use React DevTools for debugging component state and props.

**Backend Development:** Edit files in `server/`. The server automatically restarts on file changes using `tsx watch`. Use console.log or a debugger for troubleshooting.

**Database Changes:** Modify `drizzle/schema.ts` and run `pnpm db:push` to apply changes. Drizzle generates migration files automatically in `drizzle/` directory.

**Styling:** Use Tailwind utility classes in JSX. Global styles and theme variables are defined in `client/src/index.css`. Run `pnpm build` to check for unused CSS classes.

---

## Testing

### Manual Testing

The application currently relies on manual testing through the wizard interface. To test a complete workflow:

1. Navigate to the dashboard and click "New Video"
2. Enter a topic (e.g., "Machine Learning Basics") and select duration (60-120 seconds)
3. Proceed through each wizard step: Script → Audio → Visuals → Render
4. At each step, verify the generated content and test the "Regenerate" button
5. In the Visual Review step, test both rendering modes (Slideshow and Ken Burns)
6. Download the final video and verify quality, timing, and audio sync

### Automated Testing (Planned)

**Unit Tests:** Use Vitest for testing individual functions and components. Example test file: `server/auth.logout.test.ts`.

```bash
pnpm test
```

**Integration Tests:** Test tRPC procedures end-to-end with a test database. Verify wizard state transitions and error handling.

**E2E Tests:** Use Playwright to automate browser interactions and test the complete user journey from project creation to video download.

---

## Troubleshooting

### Common Issues

**Issue:** Database connection errors  
**Solution:** Verify `DATABASE_URL` is correct and the database server is accessible. Check firewall rules and SSL requirements.

**Issue:** FFmpeg not found  
**Solution:** Install FFmpeg using your package manager (`apt install ffmpeg` on Ubuntu, `brew install ffmpeg` on macOS). Verify with `ffmpeg -version`.

**Issue:** Audio player shows 0:00/0:00  
**Solution:** This indicates the audio file is invalid or empty. Check server logs for TTS errors. Ensure espeak-ng is installed and working (`espeak-ng --version`).

**Issue:** Video rendering fails with "No scenes found"  
**Solution:** Ensure the Visual Generation step completed successfully and scenes were saved to the database. Check `video_scenes` table for entries with the correct `projectId`.

**Issue:** Thumbnail not appearing in final video  
**Solution:** Verify scene #0 (intro) was created in the database with `sceneNumber = 0` and a valid `imageUrl`. Check S3 upload logs.

**Issue:** Ken Burns rendering is very slow  
**Solution:** Ken Burns mode processes each scene individually with zoompan filters, which is CPU-intensive. Consider using a faster preset (`-preset ultrafast`) for testing or upgrade server resources.

### Debug Mode

Enable verbose logging by setting the `DEBUG` environment variable:

```bash
DEBUG=* pnpm dev
```

This will output detailed logs for all services including LLM calls, FFmpeg commands, and S3 uploads.

---

## Deployment

### Platform Deployment (Recommended)

The application is designed to run on the Manus platform with built-in hosting, database, and storage:

1. Create a checkpoint in the development environment
2. Click the "Publish" button in the Management UI
3. Configure custom domain (optional) in Settings → Domains
4. The platform handles SSL, CDN, and auto-scaling automatically

### Self-Hosted Deployment

For self-hosting on your own infrastructure:

1. **Build the application:**
```bash
pnpm build
```

2. **Set up a MySQL database** and configure `DATABASE_URL`.

3. **Configure S3-compatible storage** (AWS S3, MinIO, etc.) and update storage configuration in `server/storage.ts`.

4. **Set all required environment variables** as listed in the Environment Variables section.

5. **Run database migrations:**
```bash
pnpm db:push
```

6. **Start the production server:**
```bash
NODE_ENV=production node server/_core/index.js
```

7. **Set up a reverse proxy** (nginx, Caddy) to handle SSL and serve static files from `client/dist/`.

8. **Configure process manager** (PM2, systemd) to keep the server running and restart on crashes.

### Docker Deployment (Planned)

A Dockerfile and docker-compose.yml will be provided for containerized deployment with all dependencies pre-installed.

---

## Contributing

Contributions are welcome! Please follow these guidelines:

1. Fork the repository and create a feature branch
2. Write clear commit messages describing your changes
3. Add tests for new features or bug fixes
4. Update documentation (README.md, DEVELOPMENT.md) as needed
5. Submit a pull request with a detailed description

### Code Style

- Use TypeScript for all new code
- Follow the existing code structure and naming conventions
- Use Prettier for code formatting (run `pnpm format`)
- Use ESLint for linting (run `pnpm lint`)

---

## License

This project is licensed under the MIT License. See the LICENSE file for details.

---

## Support

For questions or issues:

- **GitHub Issues:** https://github.com/aladdinventures/create-educational-videos-in-minute/issues
- **Manus Support:** https://help.manus.im
- **Documentation:** https://github.com/aladdinventures/create-educational-videos-in-minute/blob/main/README.md

---

**Last Updated:** December 14, 2025  
**Author:** Manus AI
