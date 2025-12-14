// Saeed Alaediny @ 2025
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { trpc } from "@/lib/trpc";
import { Video, Clock, CheckCircle, XCircle, Loader2, Download, Eye, Plus, PlayCircle } from "lucide-react";
import { Link } from "wouter";
import { toast } from "sonner";
import { useEffect, useState } from "react";

export default function Dashboard() {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const { data: projects, isLoading: projectsLoading, refetch } = trpc.video.list.useQuery(undefined, {
    enabled: isAuthenticated
  });
  const { data: stats } = trpc.video.getStats.useQuery(undefined, {
    enabled: isAuthenticated
  });

  // Auto-refresh for processing videos
  useEffect(() => {
    if (!projects) return;
    
    const hasProcessing = projects.some(p => 
      ["generating_script", "generating_audio", "generating_visuals", "rendering"].includes(p.status)
    );
    
    if (hasProcessing) {
      const interval = setInterval(() => {
        refetch();
      }, 5000); // Refresh every 5 seconds
      
      return () => clearInterval(interval);
    }
  }, [projects, refetch]);

  if (authLoading || projectsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAuthenticated) {
    window.location.href = "/";
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container flex h-16 items-center justify-between">
          <Link href="/">
            <div className="flex items-center gap-2 cursor-pointer">
              <Video className="h-6 w-6 text-primary" />
              <span className="text-xl font-bold gradient-text">AI Video Generator</span>
            </div>
          </Link>
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground">{user?.name}</span>
            <Link href="/">
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                New Video
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <div className="container py-8 space-y-8">
        {/* Stats */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Videos</CardTitle>
              <Video className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.totalVideos || 0}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Completed</CardTitle>
              <CheckCircle className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.completedVideos || 0}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Processing</CardTitle>
              <Loader2 className="h-4 w-4 text-blue-600 animate-spin" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.processingVideos || 0}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Duration</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.totalDuration || 0} min</div>
            </CardContent>
          </Card>
        </div>

        {/* Projects List */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold">Your Videos</h2>
          </div>

          {!projects || projects.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                <Video className="h-16 w-16 text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">No videos yet</h3>
                <p className="text-muted-foreground mb-4">Create your first AI-generated video</p>
                <Link href="/">
                  <Button>
                    <Plus className="mr-2 h-4 w-4" />
                    Create Video
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {projects.map((project) => (
                <VideoProjectCard key={project.id} project={project} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function VideoProjectCard({ project }: { project: any }) {
  const [status, setStatus] = useState(project);
  const { data: statusData } = trpc.video.getStatus.useQuery(
    { projectId: project.id },
    {
      enabled: ["generating_script", "generating_audio", "generating_visuals", "rendering"].includes(project.status),
      refetchInterval: 3000 // Poll every 3 seconds for processing videos
    }
  );

  useEffect(() => {
    if (statusData) {
      setStatus((prev: any) => ({ ...prev, ...statusData }));
    }
  }, [statusData]);

  const getStatusBadge = () => {
    switch (status.status) {
      case "completed":
        return <span className="status-badge status-completed">Completed</span>;
      case "failed":
        return <span className="status-badge status-failed">Failed</span>;
      case "draft":
        return <span className="status-badge status-draft">Draft</span>;
      default:
        return <span className="status-badge status-processing">Processing</span>;
    }
  };

  const handleDownload = () => {
    if (status.videoUrl) {
      window.open(status.videoUrl, "_blank");
      toast.success("Opening video in new tab");
    }
  };

  return (
    <Card className="video-card">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <CardTitle className="text-lg line-clamp-2">{project.title}</CardTitle>
            <CardDescription className="line-clamp-2 mt-1">{project.topic}</CardDescription>
          </div>
          {getStatusBadge()}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Thumbnail */}
        {status.thumbnailUrl && (
          <div className="aspect-video rounded-lg overflow-hidden bg-muted">
            <img 
              src={status.thumbnailUrl} 
              alt={project.title}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        {/* Progress Bar */}
        {status.status !== "completed" && status.status !== "failed" && (
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">{status.currentStep || "Initializing..."}</span>
              <span className="font-medium">{status.progress || 0}%</span>
            </div>
            <div className="progress-bar">
              <div 
                className="progress-bar-fill" 
                style={{ width: `${status.progress || 0}%` }}
              />
            </div>
          </div>
        )}

        {/* Error Message */}
        {status.status === "failed" && status.error && (
          <p className="text-sm text-destructive">{status.error}</p>
        )}

        {/* Actions */}
        <div className="flex gap-2">
          {status.status === "completed" && status.videoUrl && (
            <>
              <Button size="sm" variant="default" onClick={handleDownload} className="flex-1">
                <Download className="mr-2 h-4 w-4" />
                Download
              </Button>
              <Button size="sm" variant="outline" asChild>
                <Link href={`/video/${project.id}`}>
                  <Eye className="mr-2 h-4 w-4" />
                  View
                </Link>
              </Button>
            </>
          )}
          {status.status === "draft" && (
            <Button size="sm" variant="default" asChild className="flex-1">
              <Link href={`/wizard/${project.id}`}>
                <PlayCircle className="mr-2 h-4 w-4" />
                Continue Wizard
              </Link>
            </Button>
          )}
          {status.status === "processing" && (
            <Button size="sm" variant="outline" disabled className="flex-1">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Processing...
            </Button>
          )}
        </div>

        {/* Metadata */}
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {Math.floor(project.duration / 60)} min
          </div>
          <div>
            {new Date(project.createdAt).toLocaleDateString()}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
