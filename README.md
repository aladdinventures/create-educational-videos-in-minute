# AI Video Generator - Create Educational Videos in Minutes

**Transform any topic into engaging educational videos with AI-powered automation.** Perfect for educators, content creators, and marketers who want to produce professional YouTube-ready videos without technical expertise.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js Version](https://img.shields.io/badge/node-%3E%3D22.0.0-brightgreen)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0+-blue)](https://www.typescriptlang.org/)

---

## 🎯 Overview

AI Video Generator is a comprehensive web application that automates the entire video production pipeline for educational content. Simply enter a topic, and the system generates a complete video with script, natural voice-over, scene-based visuals, and professional animations—all in minutes, not hours.

The platform provides a **step-by-step wizard interface** with full control over every stage. Review and edit scripts, preview audio, regenerate individual scenes, choose from three rendering modes, and download intermediate assets at any step.

---

## ✨ Key Features

### Automated Content Pipeline

The system generates educational scripts using advanced language models, converts text to natural speech with multiple TTS providers (espeak-ng and ElevenLabs), creates scene-specific visuals with AI image generation, and composes everything into a polished video with smooth transitions and animations.

### Three Rendering Modes

Choose the rendering quality that fits your needs. **Simple Slideshow** provides fast rendering (~30 seconds) with fade transitions between scenes. **Ken Burns Effect** adds dynamic zoom and pan animations for more engaging videos (~2-3 minutes). **Remotion Motion Graphics** delivers highest-quality React-based animations with complex effects (~5-10 minutes).

### Scene-Based Architecture

Videos are automatically divided into 5-8 scenes with accurate timing based on audio duration. Each scene has its own AI-generated visual, script text, and duration. Individual scenes can be regenerated without rebuilding the entire video, providing granular control over the final output.

### Step-by-Step Wizard

The wizard guides you through five stages: Script Generation, Audio Generation, Visual Generation, Video Rendering, and Download. At each step, you can review, edit, regenerate, or download intermediate assets. The system tracks progress in real-time and allows you to continue from where you left off.

### Professional Quality

YouTube-style thumbnails with bold text and icons serve as video intros. Smooth fade transitions connect scenes seamlessly. Audio-visual synchronization ensures perfect timing. Support for multiple video resolutions and formats makes content ready for any platform.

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
| **Video Processing** | FFmpeg + Remotion | Video composition and rendering |
| **Audio** | espeak-ng + ElevenLabs | Text-to-speech synthesis |
| **AI** | Manus Forge API | Script and scene generation |

### Project Structure

```
ai_video_generator/
├── client/                 # React frontend
│   ├── src/
│   │   ├── pages/         # Page components (Home, Dashboard, VideoWizard)
│   │   ├── components/    # Reusable UI components (shadcn/ui)
│   │   ├── lib/trpc.ts    # tRPC client configuration
│   │   └── App.tsx        # Routes and layout
│   └── public/            # Static assets
├── server/                # Express backend
│   ├── services/          # Business logic
│   │   ├── contentGenerator.ts    # Script and scene generation
│   │   ├── audioGenerator.ts      # Text-to-speech
│   │   ├── visualGenerator.ts     # Thumbnail and scene images
│   │   ├── videoComposer.ts       # FFmpeg and Remotion rendering
│   │   └── wizardSteps.ts         # Wizard state management
│   ├── trpc/              # tRPC routers
│   ├── db.ts              # Database query helpers
│   ├── routers.ts         # API procedures
│   └── _core/             # Framework (OAuth, context, LLM, storage)
├── drizzle/               # Database schema and migrations
│   └── schema.ts          # Table definitions
├── remotion/              # Remotion compositions
│   ├── index.tsx          # Entry point with registerRoot
│   ├── Root.tsx           # Composition registry
│   └── compositions/      # Scene templates
├── storage/               # S3 storage helpers
├── shared/                # Shared types and constants
├── DEVELOPMENT.md         # Technical documentation
└── README.md              # This file
```

---

## 🚀 Getting Started

### Prerequisites

Ensure the following are installed on your system:

- **Node.js** 22.x or later
- **pnpm** 9.x or later
- **FFmpeg** 4.4 or later
- **espeak-ng** (for text-to-speech)
- **ImageMagick** (for image processing)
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

# Text-to-Speech (Optional - for premium voices)
ELEVENLABS_API_KEY=your-elevenlabs-api-key

# Storage (S3-compatible)
# S3 credentials are typically injected by the Manus platform
# For self-hosting, configure your S3 provider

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

## 📖 Usage Guide

### Creating Your First Video

Navigate to the homepage and click "Create New Video". Enter your topic (e.g., "Introduction to Machine Learning"), select video duration (1-5 minutes), and choose content style (educational, professional, casual). Click "Start Wizard" to begin the automated process.

### Step-by-Step Wizard

**Step 1 - Script Generation:** The AI generates a complete script with introduction, main content, and conclusion. Review the script in the editor, make any edits, or click "Regenerate" for a different version. Click "Approve Script" to proceed.

**Step 2 - Audio Generation:** Select your TTS provider (LLM-based espeak-ng for free or ElevenLabs for premium voices). The system converts your script to natural speech. Preview the audio with the built-in player showing accurate duration. Click "Approve Audio" when satisfied.

**Step 3 - Visual Generation:** The system creates a thumbnail and 5-8 scene-specific images based on your script. Review the scene gallery showing each scene with timing, preview image, and download button. Regenerate individual scenes if needed. Click "Approve Visuals" to continue.

**Step 4 - Video Rendering:** Choose your rendering mode: Simple Slideshow (fastest, ~30 seconds), Ken Burns Effect (dynamic, ~2-3 minutes), or Remotion Motion Graphics (highest quality, ~5-10 minutes). Click "Render Final Video" and monitor progress.

**Step 5 - Download:** Preview your completed video in the player. Download the final video or individual assets (script, audio, scenes). Share your video or create a new project.

### Regenerating Scenes

In the Visual Review step, each scene card has a "Regenerate Scene" button. Click it to generate a new image for that specific scene without affecting other scenes. The system uses the same script text but creates a different visual interpretation.

---

## 🎬 Video Rendering Modes

### Simple Slideshow

The fastest rendering option uses FFmpeg to create a slideshow with fade transitions between scenes. Each scene displays for its calculated duration based on audio timing. The thumbnail appears as a 3-second intro. Rendering typically takes 20-40 seconds for a 2-minute video. Best for quick previews and rapid iteration.

### Ken Burns Effect

Adds dynamic zoom and pan animations to static images using FFmpeg's zoompan filter. Each scene smoothly zooms in or out while panning across the image, creating a more engaging viewing experience. Rendering takes 2-3 minutes for a 2-minute video. Ideal for professional educational content that needs visual interest without complex animations.

### Remotion Motion Graphics

Uses Remotion's React-based video framework for highest-quality animations with complex effects. Scenes can include fade-in/fade-out, scale animations, text overlays with custom fonts, and synchronized timing with audio. Rendering takes 5-10 minutes for a 2-minute video. Perfect for premium content requiring polished, professional animations.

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

For detailed technical documentation, see [DEVELOPMENT.md](./DEVELOPMENT.md).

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

**Issue: Remotion rendering fails**

```
Error: registerRoot not found
```

**Solution:** Ensure `server/remotion/index.tsx` exists and contains `registerRoot()` call. Verify all Remotion dependencies are installed with `pnpm install`.

**Issue: Database connection failed**

```
Error: connect ECONNREFUSED 127.0.0.1:3306
```

**Solution:** Verify your `DATABASE_URL` in `.env` and ensure MySQL/TiDB is running.

**Issue: Audio duration shows 0:00**

**Solution:** Check if espeak-ng is installed with `espeak-ng --version`. Verify the audio file was uploaded to S3 successfully.

---

## 📦 Deployment

### Production Build

1. **Build the application:**

```bash
pnpm build
```

2. **Set production environment variables** in your hosting platform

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

Built with [Manus AI Platform](https://manus.im) for AI services and infrastructure. Uses [Remotion](https://www.remotion.dev/) for React-based video rendering. Powered by [FFmpeg](https://ffmpeg.org/) for video composition. Text-to-speech by [espeak-ng](https://github.com/espeak-ng/espeak-ng) and [ElevenLabs](https://elevenlabs.io/).

---

## 📧 Support

For questions or issues, please:

- Open an issue on [GitHub Issues](https://github.com/aladdinventures/create-educational-videos-in-minute/issues)
- Contact the maintainer: [Saeed Alaediny](mailto:saeed@aladdinventures.com)

---

**Built with ❤️ by Aladdin Ventures**
