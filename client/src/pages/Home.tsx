// Saeed Alaediny @ 2025
import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { Sparkles, Video, Clock, Zap, TrendingUp } from "lucide-react";
import { Link } from "wouter";

export default function Home() {
  const { user, isAuthenticated, loading } = useAuth();
  const [topic, setTopic] = useState("");
  const [duration, setDuration] = useState(300); // 5 minutes default
  const [contentStyle, setContentStyle] = useState("educational");

  const createVideoMutation = trpc.video.create.useMutation({
    onSuccess: (data) => {
      toast.success("Video project created!", {
        description: "Your video is now being generated. Check the dashboard for progress."
      });
      // Reset form
      setTopic("");
      setDuration(300);
      // Redirect to dashboard
      window.location.href = "/dashboard";
    },
    onError: (error) => {
      toast.error("Failed to create video", {
        description: error.message
      });
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!topic.trim()) {
      toast.error("Please enter a topic");
      return;
    }

    createVideoMutation.mutate({
      topic: topic.trim(),
      duration,
      contentStyle
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-2">
            <Video className="h-6 w-6 text-primary" />
            <span className="text-xl font-bold gradient-text">AI Video Generator</span>
          </div>
          <div className="flex items-center gap-4">
            {isAuthenticated ? (
              <>
                <Link href="/dashboard">
                  <Button variant="ghost">Dashboard</Button>
                </Link>
                <span className="text-sm text-muted-foreground">{user?.name}</span>
              </>
            ) : (
              <Button asChild>
                <a href={getLoginUrl()}>Sign In</a>
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="hero-gradient py-20 md:py-32">
        <div className="container">
          <div className="max-w-3xl mx-auto text-center space-y-6">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium">
              <Sparkles className="h-4 w-4" />
              AI-Powered Video Creation
            </div>
            <h1 className="text-4xl md:text-6xl font-bold tracking-tight">
              Create Educational Videos
              <span className="block gradient-text">in Minutes, Not Hours</span>
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
              Transform any topic into engaging 2D animated videos with natural voice-over. 
              Perfect for educators, content creators, and marketers.
            </p>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-16 bg-muted/30">
        <div className="container">
          <div className="grid md:grid-cols-3 gap-8">
            <Card className="border-2">
              <CardHeader>
                <Zap className="h-10 w-10 text-primary mb-2" />
                <CardTitle>Instant Generation</CardTitle>
                <CardDescription>
                  AI creates script, voice-over, and animations automatically
                </CardDescription>
              </CardHeader>
            </Card>
            <Card className="border-2">
              <CardHeader>
                <Clock className="h-10 w-10 text-primary mb-2" />
                <CardTitle>1-30 Minutes</CardTitle>
                <CardDescription>
                  Choose your video length from 1 to 30 minutes
                </CardDescription>
              </CardHeader>
            </Card>
            <Card className="border-2">
              <CardHeader>
                <TrendingUp className="h-10 w-10 text-primary mb-2" />
                <CardTitle>Professional Quality</CardTitle>
                <CardDescription>
                  YouTube-ready videos with natural voice and smooth animations
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </div>
      </section>

      {/* Video Creation Form */}
      <section className="py-20">
        <div className="container max-w-2xl">
          <Card className="border-2 shadow-xl">
            <CardHeader>
              <CardTitle className="text-2xl">Create Your Video</CardTitle>
              <CardDescription>
                Enter your topic and preferences, then let AI do the rest
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!isAuthenticated ? (
                <div className="text-center py-8 space-y-4">
                  <p className="text-muted-foreground">Sign in to start creating videos</p>
                  <Button size="lg" asChild>
                    <a href={getLoginUrl()}>Sign In to Continue</a>
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="space-y-2">
                    <Label htmlFor="topic">Video Topic *</Label>
                    <Textarea
                      id="topic"
                      placeholder="e.g., How does photosynthesis work? Explain it in simple terms for beginners."
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                      rows={4}
                      required
                      className="resize-none"
                    />
                    <p className="text-xs text-muted-foreground">
                      Describe what you want the video to be about. Be specific for better results.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="duration">Video Duration: {Math.floor(duration / 60)} minutes</Label>
                    <Slider
                      id="duration"
                      min={60}
                      max={1800}
                      step={60}
                      value={[duration]}
                      onValueChange={(value) => setDuration(value[0] || 300)}
                      className="py-4"
                    />
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>1 min</span>
                      <span>30 min</span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="style">Content Style</Label>
                    <Select value={contentStyle} onValueChange={setContentStyle}>
                      <SelectTrigger id="style">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="educational">Educational</SelectItem>
                        <SelectItem value="entertaining">Entertaining</SelectItem>
                        <SelectItem value="professional">Professional</SelectItem>
                        <SelectItem value="casual">Casual</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <Button 
                    type="submit" 
                    size="lg" 
                    className="w-full"
                    disabled={createVideoMutation.isPending}
                  >
                    {createVideoMutation.isPending ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2" />
                        Creating...
                      </>
                    ) : (
                      <>
                        <Sparkles className="mr-2 h-4 w-4" />
                        Generate Video
                      </>
                    )}
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t py-8 bg-muted/30">
        <div className="container text-center text-sm text-muted-foreground">
          <p>© 2025 AI Video Generator. Powered by advanced AI technology.</p>
        </div>
      </footer>
    </div>
  );
}
