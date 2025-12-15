// Saeed Alaediny @ 2025
import { useState, useEffect } from "react";
import { useParams, useLocation, Link } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import {
  FileText,
  Mic,
  Image,
  Video,
  Check,
  Loader2,
  ArrowRight,
  ArrowLeft,
  RefreshCw,
  Sparkles,
  Play,
  Download,
  Edit2
} from "lucide-react";
import { VoiceSelector } from "@/components/VoiceSelector";

const STEPS = [
  { id: "init", label: "Start", icon: Sparkles },
  { id: "script", label: "Script", icon: FileText },
  { id: "audio", label: "Audio", icon: Mic },
  { id: "visual", label: "Visuals", icon: Image },
  { id: "render", label: "Render", icon: Video },
];

export default function VideoWizard() {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const { isAuthenticated } = useAuth();
  const projectId = parseInt(id || "0");

  const [editMode, setEditMode] = useState(false);
  const [editedScript, setEditedScript] = useState("");
  const [editedTitle, setEditedTitle] = useState("");
  const [ttsProvider, setTtsProvider] = useState<"elevenlabs" | "llm">("llm");
  const [selectedVoiceId, setSelectedVoiceId] = useState<string>("21m00Tcm4TlvDq8ikWAM"); // Default: Rachel
  const [videoRenderMode, setVideoRenderMode] = useState<"slideshow" | "kenburns" | "remotion">("slideshow");

  const { data: wizardState, isLoading, refetch } = trpc.wizard.getState.useQuery(
    { projectId },
    { enabled: isAuthenticated && projectId > 0, refetchInterval: 3000 }
  );

  const generateScriptMutation = trpc.wizard.generateScript.useMutation({
    onSuccess: (data) => {
      toast.success("Script generated successfully!");
      setEditedScript(data.scriptContent);
      setEditedTitle(data.title);
      refetch();
    },
    onError: (error) => {
      toast.error("Failed to generate script", { description: error.message });
    }
  });

  const updateScriptMutation = trpc.wizard.updateScript.useMutation({
    onSuccess: () => {
      toast.success("Script updated!");
      setEditMode(false);
      refetch();
    },
    onError: (error) => {
      toast.error("Failed to update script", { description: error.message });
    }
  });

  const generateAudioMutation = trpc.wizard.generateAudio.useMutation({
    onSuccess: () => {
      toast.success("Audio generated successfully!");
      refetch();
    },
    onError: (error) => {
      toast.error("Failed to generate audio", { description: error.message });
    }
  });

  const generateVisualsMutation = trpc.wizard.generateVisuals.useMutation({
    onSuccess: () => {
      toast.success("Visuals generated successfully!");
      refetch();
    },
    onError: (error) => {
      toast.error("Failed to generate visuals", { description: error.message });
    }
  });

  const renderVideoMutation = trpc.wizard.renderVideo.useMutation({
    onSuccess: () => {
      toast.success("Video rendered successfully!");
      refetch();
    },
    onError: (error) => {
      toast.error("Failed to render video", { description: error.message });
    }
  });

  const regenerateSceneMutation = trpc.wizard.regenerateScene.useMutation({
    onSuccess: () => {
      toast.success("Scene regenerated!");
      refetch();
    },
    onError: (error) => {
      toast.error("Failed to regenerate scene", { description: error.message });
    }
  });

  useEffect(() => {
    if (wizardState?.data.scriptContent) {
      setEditedScript(wizardState.data.scriptContent);
      setEditedTitle(wizardState.data.title || "");
    }
  }, [wizardState]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!wizardState) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <h2 className="text-2xl font-bold">Project not found</h2>
          <Link href="/dashboard">
            <Button>Back to Dashboard</Button>
          </Link>
        </div>
      </div>
    );
  }

  const currentStepIndex = getCurrentStepIndex(wizardState.currentStep);

  const handleGenerateScript = () => {
    generateScriptMutation.mutate({ projectId });
  };

  const handleSaveScript = () => {
    updateScriptMutation.mutate({
      projectId,
      scriptContent: editedScript,
      title: editedTitle
    });
  };

  const handleGenerateAudio = () => {
    generateAudioMutation.mutate({ 
      projectId, 
      provider: ttsProvider,
      voiceId: ttsProvider === "elevenlabs" ? selectedVoiceId : undefined
    });
  };

  const handleGenerateVisuals = () => {
    generateVisualsMutation.mutate({ projectId });
  };

  const handleRenderVideo = () => {
    renderVideoMutation.mutate({ projectId, videoRenderMode });
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container flex h-16 items-center justify-between">
          <Link href="/dashboard">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Dashboard
            </Button>
          </Link>
          <div className="flex items-center gap-2">
            <Video className="h-6 w-6 text-primary" />
            <span className="text-xl font-bold gradient-text">Video Creation Wizard</span>
          </div>
          <div className="w-32" /> {/* Spacer for centering */}
        </div>
      </header>

      <div className="container py-8 max-w-6xl">
        {/* Stepper */}
        <div className="mb-8">
          <div className="flex items-center justify-between relative">
            {/* Progress line */}
            <div className="absolute top-5 left-0 right-0 h-1 bg-muted -z-10">
              <div
                className="h-full bg-primary transition-all duration-500"
                style={{ width: `${(currentStepIndex / (STEPS.length - 1)) * 100}%` }}
              />
            </div>

            {/* Steps */}
            {STEPS.map((step, index) => {
              const Icon = step.icon;
              const isActive = index === currentStepIndex;
              const isCompleted = index < currentStepIndex;
              const isCurrent = index === currentStepIndex;

              return (
                <div key={step.id} className="flex flex-col items-center gap-2 relative">
                  <div
                    className={`
                      w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all
                      ${isCompleted ? "bg-primary border-primary text-primary-foreground" : ""}
                      ${isCurrent ? "bg-primary border-primary text-primary-foreground animate-pulse" : ""}
                      ${!isCompleted && !isCurrent ? "bg-background border-muted-foreground/30" : ""}
                    `}
                  >
                    {isCompleted ? <Check className="h-5 w-5" /> : <Icon className="h-5 w-5" />}
                  </div>
                  <span className={`text-sm font-medium ${isCurrent ? "text-primary" : "text-muted-foreground"}`}>
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Step Content */}
        <Card className="border-2">
          <CardHeader>
            <CardTitle>{getStepTitle(wizardState.currentStep)}</CardTitle>
            <CardDescription>{getStepDescription(wizardState.currentStep)}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Init Step */}
            {wizardState.currentStep === "init" && (
              <div className="space-y-4">
                <div className="bg-muted/50 p-6 rounded-lg space-y-2">
                  <h3 className="font-semibold">Project Details:</h3>
                  <p><span className="text-muted-foreground">Topic:</span> {wizardState.data.topic}</p>
                  <p><span className="text-muted-foreground">Duration:</span> {Math.floor(wizardState.data.duration / 60)} minutes</p>
                  <p><span className="text-muted-foreground">Style:</span> {wizardState.data.contentStyle}</p>
                </div>
                <Button
                  onClick={handleGenerateScript}
                  disabled={generateScriptMutation.isPending}
                  size="lg"
                  className="w-full"
                >
                  {generateScriptMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Generating Script...
                    </>
                  ) : (
                    <>
                      <Sparkles className="mr-2 h-4 w-4" />
                      Generate Script
                    </>
                  )}
                </Button>
              </div>
            )}

            {/* Script Generating */}
            {wizardState.currentStep === "script_generating" && (
              <div className="flex flex-col items-center justify-center py-12 space-y-4">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
                <p className="text-lg font-medium">Generating your script...</p>
                <p className="text-sm text-muted-foreground">This may take a minute</p>
              </div>
            )}

            {/* Script Review */}
            {wizardState.currentStep === "script_review" && (
              <div className="space-y-4">
                {editMode ? (
                  <>
                    <div className="space-y-2">
                      <Label>Title</Label>
                      <Input
                        value={editedTitle}
                        onChange={(e) => setEditedTitle(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Script Content</Label>
                      <Textarea
                        value={editedScript}
                        onChange={(e) => setEditedScript(e.target.value)}
                        rows={15}
                        className="font-mono text-sm"
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button onClick={handleSaveScript} disabled={updateScriptMutation.isPending}>
                        {updateScriptMutation.isPending ? "Saving..." : "Save Changes"}
                      </Button>
                      <Button variant="outline" onClick={() => setEditMode(false)}>
                        Cancel
                      </Button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="bg-muted/50 p-6 rounded-lg space-y-4">
                      <div className="flex items-start justify-between">
                        <div>
                          <h3 className="font-semibold text-lg">{wizardState.data.title}</h3>
                        </div>
                        <div className="flex gap-2">
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => {
                              const blob = new Blob([wizardState.data.scriptContent || ""], { type: "text/plain" });
                              const url = URL.createObjectURL(blob);
                              const a = document.createElement("a");
                              a.href = url;
                              a.download = `${wizardState.data.title || "script"}.txt`;
                              a.click();
                              URL.revokeObjectURL(url);
                              toast.success("Script downloaded");
                            }}
                          >
                            <Download className="h-4 w-4 mr-2" />
                            Download
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => setEditMode(true)}>
                            <Edit2 className="h-4 w-4 mr-2" />
                            Edit
                          </Button>
                        </div>
                      </div>
                      <div className="prose prose-sm max-w-none">
                        <p className="whitespace-pre-wrap">{wizardState.data.scriptContent}</p>
                      </div>
                    </div>
                    
                    {/* TTS Provider Selection */}
                                     <div className="space-y-2">
                      <Label className="text-sm font-semibold">Choose Text-to-Speech Provider:</Label>
                      <div className="flex gap-4">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="radio"
                            name="ttsProvider"
                            value="llm"
                            checked={ttsProvider === "llm"}
                            onChange={(e) => setTtsProvider(e.target.value as "llm")}
                            className="w-4 h-4 text-primary"
                          />
                          <span className="text-sm">LLM-based TTS (Recommended)</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="radio"
                            name="ttsProvider"
                            value="elevenlabs"
                            checked={ttsProvider === "elevenlabs"}
                            onChange={(e) => setTtsProvider(e.target.value as "elevenlabs")}
                            className="w-4 h-4 text-primary"
                          />
                          <span className="text-sm">ElevenLabs (Professional)</span>
                        </label>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {ttsProvider === "llm" 
                          ? "Uses built-in AI voice generation - faster and more reliable for testing"
                          : "Uses ElevenLabs API - requires valid API key for professional quality voices"}
                      </p>
                    </div>
                    
                    {ttsProvider === "elevenlabs" && <VoiceSelector selectedVoiceId={selectedVoiceId} onVoiceChange={setSelectedVoiceId} />}
                    
                    <div className="flex gap-2">
                      <Button onClick={handleGenerateAudio} disabled={generateAudioMutation.isPending} className="flex-1">
                        {generateAudioMutation.isPending ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Generating Audio...
                          </>
                        ) : (
                          <>
                            <ArrowRight className="mr-2 h-4 w-4" />
                            Approve & Generate Audio
                          </>
                        )}
                      </Button>
                      <Button variant="outline" onClick={handleGenerateScript}>
                        Regenerate
                      </Button>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Audio Generating */}
            {wizardState.currentStep === "audio_generating" && (
              <div className="flex flex-col items-center justify-center py-12 space-y-4">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
                <p className="text-lg font-medium">Generating audio...</p>
                <p className="text-sm text-muted-foreground">Converting text to natural speech</p>
              </div>
            )}

            {/* Audio Review */}
            {wizardState.currentStep === "audio_review" && (
              <div className="space-y-4">
                <div className="bg-muted/50 p-6 rounded-lg space-y-4">
                  <div className="flex items-start justify-between">
                    <h3 className="font-semibold">Audio Preview</h3>
                    {wizardState.data.audioUrl && (
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => {
                          const a = document.createElement("a");
                          a.href = wizardState.data.audioUrl!;
                          a.download = `${wizardState.data.title || "audio"}.mp3`;
                          a.click();
                          toast.success("Audio download started");
                        }}
                      >
                        <Download className="h-4 w-4 mr-2" />
                        Download
                      </Button>
                    )}
                  </div>
                  {wizardState.data.audioUrl ? (
                    <audio controls className="w-full" key={wizardState.data.audioUrl}>
                      <source src={wizardState.data.audioUrl} type="audio/mpeg" />
                      Your browser does not support the audio element.
                    </audio>
                  ) : (
                    <p className="text-muted-foreground">Audio file not available</p>
                  )}
                  <p className="text-sm text-muted-foreground">
                    Duration: {wizardState.data.audioDuration ? `${Math.floor(wizardState.data.audioDuration / 60)} minutes` : "Unknown"}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button onClick={handleGenerateVisuals} disabled={generateVisualsMutation.isPending} className="flex-1">
                    {generateVisualsMutation.isPending ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Generating Visuals...
                      </>
                    ) : (
                      <>
                        <ArrowRight className="mr-2 h-4 w-4" />
                        Approve & Generate Visuals
                      </>
                    )}
                  </Button>
                  <Button variant="outline" onClick={handleGenerateAudio}>
                    Regenerate
                  </Button>
                </div>
              </div>
            )}

            {/* Visual Generating */}
            {wizardState.currentStep === "visual_generating" && (
              <div className="flex flex-col items-center justify-center py-12 space-y-4">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
                <p className="text-lg font-medium">Generating visuals...</p>
                <p className="text-sm text-muted-foreground">Creating animations and graphics</p>
              </div>
            )}

            {/* Visual Review */}
            {wizardState.currentStep === "visual_review" && (
              <div className="space-y-4">
                {/* Scene Gallery */}
                {wizardState.data.scenes && wizardState.data.scenes.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="font-semibold text-lg">Scene Gallery ({wizardState.data.scenes.length} scenes)</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {wizardState.data.scenes.map((scene: any) => (
                        <div key={scene.sceneNumber} className="bg-muted/50 p-4 rounded-lg space-y-3">
                          <div className="flex items-start justify-between">
                            <div>
                              <span className="text-xs font-medium text-primary">
                                {scene.sceneNumber === 0 ? "Intro" : `Scene ${scene.sceneNumber}`}
                              </span>
                              <p className="text-xs text-muted-foreground mt-1">
                                {(scene.duration / 1000).toFixed(1)}s • {scene.visualType}
                              </p>
                            </div>
                            <div className="flex gap-1">
                              {scene.imageUrl && (
                                <Button 
                                  variant="ghost" 
                                  size="sm"
                                  className="h-8 w-8 p-0"
                                  onClick={() => {
                                    const a = document.createElement("a");
                                    a.href = scene.imageUrl;
                                    a.download = `scene-${scene.sceneNumber}.png`;
                                    a.click();
                                    toast.success(`Scene ${scene.sceneNumber} download started`);
                                  }}
                                >
                                  <Download className="h-4 w-4" />
                                </Button>
                              )}
                              <Button 
                                variant="ghost" 
                                size="sm"
                                className="h-8 w-8 p-0"
                                disabled={regenerateSceneMutation.isPending}
                                onClick={() => {
                                  regenerateSceneMutation.mutate({
                                    projectId: parseInt(id!),
                                    sceneNumber: scene.sceneNumber
                                  });
                                }}
                              >
                                {regenerateSceneMutation.isPending ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <RefreshCw className="h-4 w-4" />
                                )}
                              </Button>
                            </div>
                          </div>
                          {scene.imageUrl ? (
                            <img
                              src={scene.imageUrl}
                              alt={`Scene ${scene.sceneNumber}`}
                              className="w-full rounded-md aspect-video object-cover"
                            />
                          ) : (
                            <div className="w-full aspect-video bg-muted rounded-md flex items-center justify-center">
                              <p className="text-sm text-muted-foreground">No image</p>
                            </div>
                          )}
                          <p className="text-xs text-muted-foreground line-clamp-2">
                            {scene.scriptText}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                {/* Thumbnail Preview (fallback if no scenes) */}
                {(!wizardState.data.scenes || wizardState.data.scenes.length === 0) && wizardState.data.thumbnailUrl && (
                  <div className="bg-muted/50 p-6 rounded-lg space-y-4">
                    <div className="flex items-start justify-between">
                      <h3 className="font-semibold">Visual Preview</h3>
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => {
                          const a = document.createElement("a");
                          a.href = wizardState.data.thumbnailUrl!;
                          a.download = `${wizardState.data.title || "thumbnail"}.jpg`;
                          a.click();
                          toast.success("Thumbnail download started");
                        }}
                      >
                        <Download className="h-4 w-4 mr-2" />
                        Download
                      </Button>
                    </div>
                    <img
                      src={wizardState.data.thumbnailUrl}
                      alt="Video thumbnail"
                      className="w-full rounded-lg"
                    />
                  </div>
                )}
                
                {/* Render Mode Selector */}
                <div className="bg-muted/30 p-4 rounded-lg space-y-3">
                  <Label className="text-sm font-medium">Video Rendering Mode</Label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div 
                      className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                        videoRenderMode === "slideshow" 
                          ? "border-primary bg-primary/5" 
                          : "border-border hover:border-primary/50"
                      }`}
                      onClick={() => setVideoRenderMode("slideshow")}
                    >
                      <div className="flex items-start gap-3">
                        <div className="mt-1">
                          <div className={`w-4 h-4 rounded-full border-2 ${
                            videoRenderMode === "slideshow" 
                              ? "border-primary bg-primary" 
                              : "border-border"
                          }`} />
                        </div>
                        <div className="flex-1">
                          <h4 className="font-semibold text-sm">Simple Slideshow</h4>
                          <p className="text-xs text-muted-foreground mt-1">
                            Static scenes with fade transitions. Fast rendering (~30s).
                          </p>
                        </div>
                      </div>
                    </div>
                    <div 
                      className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                        videoRenderMode === "kenburns" 
                          ? "border-primary bg-primary/5" 
                          : "border-border hover:border-primary/50"
                      }`}
                      onClick={() => setVideoRenderMode("kenburns")}
                    >
                      <div className="flex items-start gap-3">
                        <div className="mt-1">
                          <div className={`w-4 h-4 rounded-full border-2 ${
                            videoRenderMode === "kenburns" 
                              ? "border-primary bg-primary" 
                              : "border-border"
                          }`} />
                        </div>
                        <div className="flex-1">
                          <h4 className="font-semibold text-sm">Ken Burns Effect</h4>
                          <p className="text-xs text-muted-foreground mt-1">
                            Dynamic zoom & pan animations. Slower rendering (~2-3min).
                          </p>
                        </div>
                      </div>
                    </div>
                    <div 
                      className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                        videoRenderMode === "remotion" 
                          ? "border-primary bg-primary/5" 
                          : "border-border hover:border-primary/50"
                      }`}
                      onClick={() => setVideoRenderMode("remotion")}
                    >
                      <div className="flex items-start gap-3">
                        <div className="mt-1">
                          <div className={`w-4 h-4 rounded-full border-2 ${
                            videoRenderMode === "remotion" 
                              ? "border-primary bg-primary" 
                              : "border-border"
                          }`} />
                        </div>
                        <div className="flex-1">
                          <h4 className="font-semibold text-sm">🎨 Remotion Motion Graphics</h4>
                          <p className="text-xs text-muted-foreground mt-1">
                            React-based animations with highest quality. Slowest rendering (~5-10min).
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <Button onClick={handleRenderVideo} disabled={renderVideoMutation.isPending} className="w-full" size="lg">
                  {renderVideoMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Rendering Video...
                    </>
                  ) : (
                    <>
                      <Video className="mr-2 h-4 w-4" />
                      Render Final Video ({videoRenderMode === "remotion" ? "Remotion" : videoRenderMode === "kenburns" ? "Ken Burns" : "Slideshow"})
                    </>
                  )}
                </Button>
              </div>
            )}

            {/* Rendering */}
            {wizardState.currentStep === "rendering" && (
              <div className="flex flex-col items-center justify-center py-12 space-y-4">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
                <p className="text-lg font-medium">Rendering final video...</p>
                <p className="text-sm text-muted-foreground">Combining audio, visuals, and effects</p>
                <div className="w-full max-w-md">
                  <div className="progress-bar">
                    <div className="progress-bar-fill" style={{ width: `${wizardState.progress}%` }} />
                  </div>
                  <p className="text-center text-sm text-muted-foreground mt-2">{wizardState.progress}%</p>
                </div>
              </div>
            )}

            {/* Completed */}
            {wizardState.currentStep === "completed" && (
              <div className="space-y-4">
                <div className="text-center py-8 space-y-4">
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-100 text-green-600">
                    <Check className="h-8 w-8" />
                  </div>
                  <h3 className="text-2xl font-bold">Video Completed!</h3>
                  <p className="text-muted-foreground">Your video has been generated successfully</p>
                </div>

                {wizardState.data.videoUrl && (
                  <div className="space-y-4">
                    <video controls className="w-full rounded-lg">
                      <source src={wizardState.data.videoUrl} type="video/mp4" />
                      Your browser does not support the video tag.
                    </video>
                    <div className="flex gap-2">
                      <Button asChild className="flex-1">
                        <a href={wizardState.data.videoUrl} download>
                          <Download className="mr-2 h-4 w-4" />
                          Download Video
                        </a>
                      </Button>
                      <Button variant="outline" asChild>
                        <Link href="/dashboard">View Dashboard</Link>
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function getCurrentStepIndex(currentStep: string): number {
  if (currentStep === "init") return 0;
  if (currentStep === "script_generating" || currentStep === "script_review") return 1;
  if (currentStep === "audio_generating" || currentStep === "audio_review") return 2;
  if (currentStep === "visual_generating" || currentStep === "visual_review") return 3;
  if (currentStep === "rendering" || currentStep === "completed") return 4;
  return 0;
}

function getStepTitle(currentStep: string): string {
  if (currentStep === "init") return "Ready to Start";
  if (currentStep === "script_generating") return "Generating Script";
  if (currentStep === "script_review") return "Review & Edit Script";
  if (currentStep === "audio_generating") return "Generating Audio";
  if (currentStep === "audio_review") return "Review Audio";
  if (currentStep === "visual_generating") return "Generating Visuals";
  if (currentStep === "visual_review") return "Review Visuals";
  if (currentStep === "rendering") return "Rendering Video";
  if (currentStep === "completed") return "Video Ready!";
  return "Video Creation";
}

function getStepDescription(currentStep: string): string {
  if (currentStep === "init") return "Click below to start generating your video script";
  if (currentStep === "script_generating") return "AI is creating your video script...";
  if (currentStep === "script_review") return "Review the generated script and make any edits before proceeding";
  if (currentStep === "audio_generating") return "Converting your script to natural speech...";
  if (currentStep === "audio_review") return "Listen to the audio and approve to continue";
  if (currentStep === "visual_generating") return "Creating animations and graphics for your video...";
  if (currentStep === "visual_review") return "Review the visual elements";
  if (currentStep === "rendering") return "Combining everything into your final video...";
  if (currentStep === "completed") return "Your video is ready to download and share!";
  return "Follow the steps to create your video";
}
