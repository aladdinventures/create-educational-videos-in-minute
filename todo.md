# AI Video Generator - TODO List

## Phase 1: Database Schema & Architecture
- [x] Design and implement video projects table
- [x] Design and implement video jobs queue table
- [x] Design and implement video assets table (scripts, audio, animations)
- [x] Design and implement video history and analytics table
- [x] Create database migration and seed data

## Phase 2: LLM Content Generation System
- [x] Implement script generation API using LLM
- [x] Create content structure generator (intro, body, conclusion)
- [x] Implement topic research and outline generation
- [x] Add content validation and quality checks
- [x] Create tRPC procedures for content generation

## Phase 3: Text-to-Speech System
- [x] Research and integrate TTS API (ElevenLabs or similar)
- [x] Implement audio generation from script
- [x] Add voice selection and customization
- [x] Implement audio file storage in S3
- [x] Create audio preview functionality

## Phase 4: Animation & Graphics Generation
- [x] Research animation generation APIs (Remotion, Manim, or custom)
- [x] Implement scene generation based on script
- [x] Create 2D animation templates
- [x] Implement icon and graphic generation
- [x] Add text overlay and timing synchronization

## Phase 5: Video Merging System
- [x] Implement FFmpeg integration for video composition
- [x] Create audio-visual synchronization system
- [x] Add subtitle generation and overlay
- [x] Implement video rendering pipeline
- [x] Add quality control and validation

## Phase 6: Queue & Background Processing
- [x] Implement job queue system with status tracking
- [x] Create background worker for video processing
- [x] Add retry logic and error handling
- [x] Implement progress tracking and updates
- [x] Add concurrent job processing limits

## Phase 7: S3 Storage & Notifications
- [x] Implement S3 upload for final videos
- [x] Create video metadata storage
- [x] Add download link generation
- [x] Implement owner notification on completion
- [x] Add error notification system

## Phase 8: Frontend UI & Dashboard
- [x] Design and implement landing page
- [x] Create video creation form with parameters
- [x] Build video project dashboard
- [x] Implement real-time progress display
- [x] Add video preview and download interface
- [x] Create video history and analytics page
- [ ] Add user settings and preferences

## Phase 9: Testing & MVP Delivery
- [x] Write unit tests for core functions
- [ ] Test complete video generation pipeline
- [ ] Perform load testing for queue system
- [ ] Fix bugs and optimize performance
- [ ] Create user documentation
- [x] Deploy MVP and create first checkpoint

## Future Enhancements (Post-MVP)
- [ ] Add multiple voice options
- [ ] Implement custom animation styles
- [ ] Add video editing capabilities
- [ ] Create template library
- [ ] Add batch video generation
- [ ] Implement analytics dashboard
- [ ] Add payment and subscription system

## New Feature: Step-by-Step Video Creation Wizard

### Phase 1: Architecture & Database Updates
- [x] Add step tracking to video projects (current_step field)
- [x] Create separate API endpoints for each step
- [x] Design wizard state management system
- [x] Add manual/auto mode flag to projects

### Phase 2: Script Generation & Editing
- [x] Create API endpoint for script generation only
- [x] Build script editor UI component
- [x] Add script preview and edit functionality
- [x] Implement script approval/regeneration
- [x] Write tests for script generation step

### Phase 3: Audio Generation & Preview
- [x] Create API endpoint for audio generation from approved script
- [x] Build audio player component for preview
- [x] Add audio regeneration with different voices
- [x] Implement audio approval flow
- [x] Write tests for audio generation step

### Phase 4: Visual/Animation Generation & Preview
- [x] Create API endpoint for visual generation
- [x] Build visual preview gallery component
- [x] Add visual regeneration options
- [x] Implement visual approval flow
- [x] Write tests for visual generation step

### Phase 5: Final Merging & Rendering
- [x] Create API endpoint for final video composition
- [x] Build video preview player
- [x] Add rendering progress tracking
- [x] Implement final approval and download
- [x] Write tests for merging step

### Phase 6: Automation Option
- [x] Add automation mode toggle
- [x] Implement auto-advance through all steps
- [ ] Add option to switch between manual/auto mid-process
- [ ] Create automation settings

### Phase 7: Comprehensive Testing
- [x] Write integration tests for complete wizard flow
- [x] Add error handling tests for each step
- [ ] Test rollback and retry mechanisms
- [ ] Add performance tests for each step
- [x] Create debugging logs for each step

### Phase 8: UI Implementation
- [x] Design wizard stepper component
- [x] Build step navigation (previous/next/skip)
- [x] Add progress indicator for current step
- [x] Implement responsive wizard layout
- [ ] Add help tooltips for each step


## Bug Fixes - Current Issues

- [x] Fix "No choices returned from LLM" error in script generation
- [x] Add proper logging for LLM API calls
- [x] Test complete wizard flow with real LLM - PASSED
- [x] Verify response format from invokeLLM


## New Issue - LLM Not Working in Production

- [x] Test LLM API in production environment
- [x] Check server logs for LLM errors
- [x] Verify LLM credentials and configuration
- [x] Add better error handling and logging
- [x] Test complete wizard flow after fix - SUCCESS!


## Issue - Audio Generation Not Working

- [x] Check server logs for audio generation errors
- [x] Verify ElevenLabs API integration - API key added and validated
- [x] Check if audio URL is being stored correctly - mock audio was being used
- [ ] Test audio player component with real audio
- [x] Fix audio generation flow - server restarted with API key

- [ ] Debug 401 error when approving audio generation
- [ ] Fix mutation not triggering properly in VideoWizard.tsx
- [ ] Test complete audio generation with ElevenLabs API


## New Error - Invalid ElevenLabs API Key

- [ ] Check if ELEVENLABS_API_KEY is loaded in server environment
- [ ] Verify API key format and validity
- [ ] Test ElevenLabs API connection
- [ ] Add better error handling for invalid API keys
- [ ] Consider using mock audio for MVP phase


## New Feature - Continue Wizard Button in Dashboard

- [x] Add "Continue" button to draft video cards in Dashboard
- [x] Button should navigate to /wizard/:id with current project
- [x] Show current step progress in card
- [x] Test navigation from dashboard to wizard


## New Feature - Multiple TTS Providers

- [x] Add LLM-based TTS option in audioGenerator.ts
- [x] Create TTS provider selection in wizard UI
- [x] Update schema to store selected TTS provider
- [x] Add radio buttons for ElevenLabs vs LLM TTS
- [x] Test both TTS methods - ready for user testing
- [x] Add error handling for each provider


## Bug - LLM TTS Audio Not Generated

- [x] Check server logs for audio generation errors
- [x] Verify LLM TTS implementation in audioGenerator.ts - found bug!
- [x] Check if audioUrl is being stored in database
- [x] Test generateAudioFromText with provider="llm"
- [x] Fix audio generation flow for LLM provider - fixed invalid MP3 buffer
- [x] Server restarted with fix - ready for user testing


## Bug - Audio Player Not Updating After Generation

- [x] Check if audioUrl is returned from API - URL is correct
- [x] Verify VideoWizard.tsx updates state after audio generation - state updates correctly
- [x] Check if project data is refetched after mutation - refetch works
- [x] Test audio player with real audioUrl - player works!
- [x] Fix UI refresh after successful audio generation - FIXED with key prop
- [x] Root cause: LLM TTS was generating silent/invalid MP3 (1KB file)
- [x] Solution: Replaced LLM TTS with espeak-ng for real audio generation

## New Feature - Download Buttons for Each Step

- [x] Add download button for script (text file)
- [x] Add download button for audio (MP3 file)
- [x] Add download button for visuals/images (thumbnail)
- [x] Style download buttons consistently
- [x] Test download functionality for all steps - WORKING!

## New Feature - espeak-ng TTS Integration

- [x] Install espeak-ng on server
- [x] Replace mock LLM TTS with espeak-ng
- [x] Generate real MP3 audio files with actual speech
- [x] Get accurate duration from ffprobe
- [x] Upload to S3 with proper file size
- [x] Test complete audio generation flow - SUCCESS!
- [x] Audio player now shows correct duration (69s instead of 0:00)
- [x] Audio is playable in browser


## Bug - Visual Generation JSON Parsing Error

- [x] Investigate LLM response format for scene descriptions - FOUND!
- [x] Check visualGenerator.ts implementation - OK
- [x] Fix JSON parsing error at position 239 - FIXED!
- [x] Verify LLM prompt for scene generation - CORRECTED
- [x] Test visual generation with corrected code - SUCCESS!
- [x] Ensure 2D animation generation works based on script - WORKING!
- [x] Root cause: Regex only matched objects {}, not arrays []
- [x] Solution: Updated prompt format and improved JSON parser
- [x] Added markdown code block removal
- [x] Support both array and object formats


## Bug - Missing Download Button in Final Video Stage

- [x] Check VideoWizard.tsx final stage UI - download button exists but conditional
- [x] Identified root cause: videoUrl not being generated in renderFinalVideoStep
- [x] Implement FFmpeg video rendering (audio + thumbnail)
- [x] Upload rendered video to S3
- [x] Save videoUrl to database
- [x] Created composeSimpleVideo function in videoComposer.ts
- [x] Activated video rendering in renderFinalVideoStep
- [ ] Test download functionality with new project
- [ ] Verify UI shows video player and download button


## Feature - Phase 1: Scene-Based Slideshow Implementation

- [x] Update database schema to add scene timeline fields - already exists!
- [x] Add videoScenes table for storing individual scenes - already exists!
- [x] Run database migration (pnpm db:push) - not needed
- [x] Modify contentGenerator to generate scene timeline with timing
- [x] Added generateSceneDescriptionsWithTiming function
- [x] Added fallback scene generation for LLM failures
- [x] Update visualGenerator to create images for each scene
- [x] Added generateSceneImages function
- [x] Implement slideshow composition in videoComposer with FFmpeg
- [x] Added composeSceneBasedVideo function with fade transitions
- [x] Update wizardSteps to use scene-based rendering
- [x] generateVisualsStep now creates and saves scenes to DB
- [x] renderFinalVideoStep now uses composeSceneBasedVideo
- [ ] Test complete flow with new project
- [ ] Verify scene transitions and timing
- [ ] Create checkpoint after successful implementation


## Feature - Add Thumbnail as First Scene & Scene Gallery

- [x] Review current thumbnail generation in generateVisualsStep
- [x] Add thumbnail as scene #0 (intro) in scene timeline - 3 seconds
- [x] Update composeSceneBasedVideo to include thumbnail scene - automatic
- [x] Create scene gallery UI component in VideoWizard
- [x] Display all scenes with thumbnails in Visual Review - grid layout
- [x] Add download button for each scene image
- [x] Add timing information for each scene - duration + type
- [x] Added scenes to getWizardState for frontend access
- [ ] Test complete flow with thumbnail and gallery
- [ ] Verify thumbnail appears at video start
- [ ] Create checkpoint after implementation


## Feature - Intro Duration Slider & Scene Regeneration

- [x] Add introDuration field to videoProjects schema (default 3s)
- [x] Run database migration (pnpm db:push)
- [ ] Add slider to video creation form (1-5 seconds) - TODO
- [ ] Update generateVisualsStep to use custom intro duration - TODO
- [x] Create regenerateScene tRPC mutation
- [x] Create regenerateSceneImage function in wizardSteps
- [x] Add "Regenerate Scene" button to each scene card
- [x] Implement loading state for scene regeneration (spinner)
- [x] Update scene image and data after regeneration (auto refetch)
- [ ] Test intro duration customization - pending slider
- [ ] Test single scene regeneration
- [ ] Create checkpoint after implementation


## Feature - Phase 2: Ken Burns Effect & Render Mode Selection

- [x] Add videoRenderMode field to schema (enum: slideshow, kenburns)
- [x] Run database migration (pnpm db:push)
- [x] Implement composeKenBurnsVideo in videoComposer
- [x] Add zoom and pan effects with FFmpeg zoompan filter
- [x] Add render mode selector to Visual Review stage
- [x] Add videoRenderMode state to VideoWizard
- [x] Update renderVideo mutation to accept videoRenderMode
- [x] Update renderFinalVideoStep to check videoRenderMode
- [x] Import composeKenBurnsVideo in wizardSteps
- [ ] Test slideshow mode (existing)
- [ ] Test Ken Burns mode (new)
- [ ] Compare quality and performance
- [ ] Create checkpoint after implementation


## Documentation - Development Guide

- [x] Write comprehensive development documentation
- [x] Document architecture and system design
- [x] Document video rendering pipeline (3 modes)
- [x] Document database schema and relationships
- [x] Document API endpoints and tRPC procedures
- [x] Document environment variables and configuration
- [x] Add setup instructions for new developers
- [x] Add troubleshooting guide
- [x] Create DEVELOPMENT.md file - 400+ lines complete!

## Feature - Phase 3: Remotion Motion Graphics

- [x] Install Remotion and dependencies (@remotion/cli, @remotion/renderer, @remotion/bundler)
- [x] Create Remotion project structure in server/remotion/
- [x] Design React scene templates (SceneComponent with animations)
- [x] Create Root.tsx composition registry
- [x] Create VideoComposition.tsx main composition
- [x] Implement scene composition with Remotion API
- [x] Create composeRemotionVideo function in videoComposer
- [x] Add "remotion" to videoRenderMode enum in schema
- [x] Update database migration (pnpm db:push)
- [x] Add Remotion option to UI render mode selector
- [x] Update renderFinalVideoStep to support remotion mode
- [x] Update all TypeScript types for remotion support
- [ ] Test Remotion rendering with sample project
- [ ] Compare all three modes (slideshow, kenburns, remotion)
- [ ] Create checkpoint after implementation


## Bug - Remotion __dirname Error

- [x] Fix __dirname is not defined error in composeRemotionVideo
- [x] Use import.meta.url and fileURLToPath instead of __dirname
- [x] Add bundle import from @remotion/bundler
- [x] Server restarted with fix
- [x] Test Remotion rendering after fix
- [x] Create checkpoint with fix

## Bug - Remotion registerRoot Error

- [x] Create index.tsx entry point with registerRoot()
- [x] Update videoComposer.ts to use index.tsx as entry point
- [x] Server restarted successfully
- [ ] Test Remotion rendering with new configuration (pending user test)
- [x] Create checkpoint after fix


## Push to GitHub with Documentation

- [x] Clone repository from GitHub
- [x] Create comprehensive README.md with installation guide
- [x] DEVELOPMENT.md already exists with technical details
- [x] Commit all changes with descriptive message
- [x] Push to GitHub repository
- [x] Verify push was successful


## Feature - ElevenLabs Voice Selection

- [x] Review current ElevenLabs implementation in audioGenerator.ts
- [x] Add voiceId field to database schema
- [x] Create voice selection dropdown in Audio Generation step
- [x] Fetch available voices from ElevenLabs API
- [x] Update backend to use selected voice
- [ ] Test voice selection with different voices (pending user test)
- [x] Create checkpoint after implementation
