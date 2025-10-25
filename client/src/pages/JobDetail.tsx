import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { APP_LOGO, APP_TITLE } from "@/const";
import { trpc } from "@/lib/trpc";
import { ArrowLeft, Copy, Download, Loader2, Sparkles, Image as ImageIcon } from "lucide-react";
import { useParams, useLocation } from "wouter";
import { toast } from "sonner";
import { useState } from "react";

export default function JobDetail() {
  const params = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const jobId = parseInt(params.id || "0");
  const [showPolished, setShowPolished] = useState(true);

  const jobQuery = trpc.jobs.get.useQuery({ jobId }, { enabled: !!jobId });
  const postsQuery = trpc.jobs.posts.useQuery({ jobId }, { enabled: !!jobId });
  const provenanceQuery = trpc.jobs.provenance.useQuery({ jobId }, { enabled: !!jobId });
  const imagesQuery = trpc.jobs.images.useQuery({ jobId }, { enabled: !!jobId });

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard!");
  };

  const downloadPost = (content: string, variant: string) => {
    const blob = new Blob([content], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `linkedin_post_${variant}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("Post downloaded!");
  };

  if (jobQuery.isLoading || postsQuery.isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (jobQuery.error || !jobQuery.data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="max-w-md">
          <CardContent className="p-6 text-center">
            <p className="text-red-600">Error: {jobQuery.error?.message || "Job not found"}</p>
            <Button className="mt-4" onClick={() => navigate("/")}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Home
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const job = jobQuery.data;
  const posts = postsQuery.data || [];
  const provenance = provenanceQuery.data;
  const images = imagesQuery.data || [];

  const shortPost = posts.find(p => p.variant === "short");
  const longPost = posts.find(p => p.variant === "long");
  const threadPost = posts.find(p => p.variant === "thread");

  const titleImage = images.find(img => img.imageType === "title");
  const technicalImage = images.find(img => img.imageType === "technical");

  const getDisplayContent = (post: typeof shortPost) => {
    if (!post) return "";
    if (showPolished && post.polishedContent) {
      return post.polishedContent;
    }
    return post.content;
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-white dark:bg-gray-900">
        <div className="container py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {APP_LOGO && <img src={APP_LOGO} alt={APP_TITLE} className="h-8" />}
            <h1 className="text-2xl font-bold text-foreground">{APP_TITLE}</h1>
          </div>
          <Button variant="outline" size="sm" onClick={() => navigate("/")}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Jobs
          </Button>
        </div>
      </header>

      <main className="container py-8">
        <div className="max-w-5xl mx-auto space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Job Details</CardTitle>
              <CardDescription>{job.repoUrl}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">Branch</p>
                  <p className="font-medium">{job.repoBranch}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Style</p>
                  <p className="font-medium capitalize">{job.style}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Max Commits</p>
                  <p className="font-medium">{job.maxCommits}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Status</p>
                  <p className="font-medium capitalize">{job.status}</p>
                </div>
              </div>
              {job.piiDetected && (
                <div className="mt-4 p-3 bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-md">
                  <p className="text-sm text-orange-800 dark:text-orange-200">
                    ⚠️ PII was detected and automatically redacted from this repository
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {(job.commitGraphUrl || images.length > 0) && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ImageIcon className="h-5 w-5" />
                  Generated Visuals
                </CardTitle>
                <CardDescription>
                  AI-generated images and commit history visualization
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {job.commitGraphUrl && (
                    <div className="space-y-2">
                      <p className="text-sm font-medium">Commit Graph</p>
                      <img 
                        src={job.commitGraphUrl} 
                        alt="Commit Graph" 
                        className="w-full rounded-lg border"
                      />
                    </div>
                  )}
                  {titleImage && (
                    <div className="space-y-2">
                      <p className="text-sm font-medium">Title Image</p>
                      <img 
                        src={titleImage.imageUrl} 
                        alt="Title Image" 
                        className="w-full rounded-lg border"
                      />
                    </div>
                  )}
                  {technicalImage && (
                    <div className="space-y-2">
                      <p className="text-sm font-medium">Technical Diagram</p>
                      <img 
                        src={technicalImage.imageUrl} 
                        alt="Technical Diagram" 
                        className="w-full rounded-lg border"
                      />
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Generated Posts</CardTitle>
                  <CardDescription>
                    Choose the variant that best fits your needs
                  </CardDescription>
                </div>
                {posts.some(p => p.polishedContent) && (
                  <Button
                    variant={showPolished ? "default" : "outline"}
                    size="sm"
                    onClick={() => setShowPolished(!showPolished)}
                  >
                    <Sparkles className="mr-2 h-4 w-4" />
                    {showPolished ? "LinkedIn Polish" : "Original"}
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="short" className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="short">Short Post</TabsTrigger>
                  <TabsTrigger value="long">Long Post</TabsTrigger>
                  <TabsTrigger value="thread">Thread/Carousel</TabsTrigger>
                </TabsList>

                <TabsContent value="short" className="space-y-4">
                  {shortPost ? (
                    <>
                      <div className="flex gap-2 justify-end">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => copyToClipboard(getDisplayContent(shortPost))}
                        >
                          <Copy className="mr-2 h-4 w-4" />
                          Copy
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => downloadPost(getDisplayContent(shortPost), "short")}
                        >
                          <Download className="mr-2 h-4 w-4" />
                          Download
                        </Button>
                      </div>
                      <div className="p-4 bg-muted rounded-lg whitespace-pre-wrap text-sm">
                        {getDisplayContent(shortPost)}
                      </div>
                    </>
                  ) : (
                    <p className="text-muted-foreground">No short post generated</p>
                  )}
                </TabsContent>

                <TabsContent value="long" className="space-y-4">
                  {longPost ? (
                    <>
                      <div className="flex gap-2 justify-end">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => copyToClipboard(getDisplayContent(longPost))}
                        >
                          <Copy className="mr-2 h-4 w-4" />
                          Copy
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => downloadPost(getDisplayContent(longPost), "long")}
                        >
                          <Download className="mr-2 h-4 w-4" />
                          Download
                        </Button>
                      </div>
                      <div className="p-4 bg-muted rounded-lg whitespace-pre-wrap text-sm">
                        {getDisplayContent(longPost)}
                      </div>
                    </>
                  ) : (
                    <p className="text-muted-foreground">No long post generated</p>
                  )}
                </TabsContent>

                <TabsContent value="thread" className="space-y-4">
                  {threadPost ? (
                    <>
                      <div className="flex gap-2 justify-end">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => copyToClipboard(getDisplayContent(threadPost))}
                        >
                          <Copy className="mr-2 h-4 w-4" />
                          Copy
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => downloadPost(getDisplayContent(threadPost), "thread")}
                        >
                          <Download className="mr-2 h-4 w-4" />
                          Download
                        </Button>
                      </div>
                      <div className="p-4 bg-muted rounded-lg whitespace-pre-wrap text-sm">
                        {getDisplayContent(threadPost)}
                      </div>
                    </>
                  ) : (
                    <p className="text-muted-foreground">No thread post generated</p>
                  )}
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          {provenance && (
            <Card>
              <CardHeader>
                <CardTitle>Provenance</CardTitle>
                <CardDescription>
                  Cryptographic verification of the source material
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm font-mono">
                  <div>
                    <span className="text-muted-foreground">HEAD Commit:</span>{" "}
                    <span className="text-foreground">{provenance.headCommit}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Monolith Hash:</span>{" "}
                    <span className="text-foreground break-all">{provenance.monolithHash}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Tree Hash:</span>{" "}
                    <span className="text-foreground break-all">{provenance.treeHash}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Commits Hash:</span>{" "}
                    <span className="text-foreground break-all">{provenance.commitsHash}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">README Hash:</span>{" "}
                    <span className="text-foreground break-all">{provenance.readmeHash}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}

