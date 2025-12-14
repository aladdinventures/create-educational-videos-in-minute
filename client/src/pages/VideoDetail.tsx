// Saeed Alaediny @ 2025
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { trpc } from "@/lib/trpc";
import { Video, Download, ArrowLeft, Clock, Calendar } from "lucide-react";
import { Link, useParams } from "wouter";
import { toast } from "sonner";

export default function VideoDetail() {
  const { id } = useParams<{ id: string }>();
  const { isAuthenticated } = useAuth();
  const projectId = parseInt(id || "0");

  const { data, isLoading } = trpc.video.getWithScenes.useQuery(
    { id: projectId },
    { enabled: isAuthenticated && projectId > 0 }
  );

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <h2 className="text-2xl font-bold">Video not found</h2>
          <Link href="/dashboard">
            <Button>Back to Dashboard</Button>
          </Link>
        </div>
      </div>
    );
  }

  const { project, scenes } = data;

  const handleDownload = () => {
    if (project.videoUrl) {
      window.open(project.videoUrl, "_blank");
      toast.success("Opening video in new tab");
    }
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
            <span className="text-xl font-bold gradient-text">AI Video Generator</span>
          </div>
        </div>
      </header>

      <div className="container py-8 max-w-6xl">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Video Player */}
            {project.status === "completed" && project.videoUrl && (
              <Card>
                <CardContent className="p-0">
                  <div className="aspect-video bg-black rounded-lg overflow-hidden">
                    <video 
                      controls 
                      className="w-full h-full"
                      poster={project.thumbnailUrl || undefined}
                    >
                      <source src={project.videoUrl} type="video/mp4" />
                      Your browser does not support the video tag.
                    </video>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Thumbnail Preview for non-completed */}
            {project.status !== "completed" && project.thumbnailUrl && (
              <Card>
                <CardContent className="p-0">
                  <div className="aspect-video bg-muted rounded-lg overflow-hidden">
                    <img 
                      src={project.thumbnailUrl} 
                      alt={project.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Video Info */}
            <Card>
              <CardHeader>
                <CardTitle>{project.title}</CardTitle>
                <CardDescription>{project.topic}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-6 text-sm text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    {Math.floor(project.duration / 60)} minutes
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    {new Date(project.createdAt).toLocaleDateString()}
                  </div>
                </div>

                {project.status === "completed" && (
                  <Button onClick={handleDownload} className="w-full">
                    <Download className="mr-2 h-4 w-4" />
                    Download Video
                  </Button>
                )}
              </CardContent>
            </Card>

            {/* Script */}
            {project.scriptContent && (
              <Card>
                <CardHeader>
                  <CardTitle>Script</CardTitle>
                  <CardDescription>Generated video script</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="prose prose-sm max-w-none">
                    <p className="whitespace-pre-wrap text-sm">{project.scriptContent}</p>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Status */}
            <Card>
              <CardHeader>
                <CardTitle>Status</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="capitalize">{project.status.replace(/_/g, " ")}</span>
                    <span className="font-medium">{project.progress}%</span>
                  </div>
                  <div className="progress-bar">
                    <div 
                      className="progress-bar-fill" 
                      style={{ width: `${project.progress}%` }}
                    />
                  </div>
                </div>

                {project.errorMessage && (
                  <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-lg">
                    {project.errorMessage}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Details */}
            <Card>
              <CardHeader>
                <CardTitle>Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Content Style</span>
                  <span className="font-medium capitalize">{project.contentStyle}</span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Target Duration</span>
                  <span className="font-medium">{Math.floor(project.duration / 60)} min</span>
                </div>
                {project.videoDurationActual && (
                  <>
                    <Separator />
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Actual Duration</span>
                      <span className="font-medium">{Math.floor(project.videoDurationActual / 60)} min</span>
                    </div>
                  </>
                )}
                {project.fileSize && (
                  <>
                    <Separator />
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">File Size</span>
                      <span className="font-medium">{(project.fileSize / 1024 / 1024).toFixed(2)} MB</span>
                    </div>
                  </>
                )}
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Created</span>
                  <span className="font-medium">{new Date(project.createdAt).toLocaleDateString()}</span>
                </div>
                {project.completedAt && (
                  <>
                    <Separator />
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Completed</span>
                      <span className="font-medium">{new Date(project.completedAt).toLocaleDateString()}</span>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            {/* Scenes */}
            {scenes && scenes.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Scenes</CardTitle>
                  <CardDescription>{scenes.length} scenes</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {scenes.map((scene, index) => (
                    <div key={scene.id} className="text-sm space-y-1">
                      <div className="font-medium">Scene {index + 1}</div>
                      <div className="text-muted-foreground line-clamp-2">
                        {scene.scriptText}
                      </div>
                      {index < scenes.length - 1 && <Separator className="mt-3" />}
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
