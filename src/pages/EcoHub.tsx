import { useEffect, useRef, useState } from 'react';
import { Plus, Loader2, RefreshCw, Camera, X } from 'lucide-react';
import { useEcoFeed } from '@/hooks/useEcoFeed';
import { EcoFeedPost } from '@/components/ecohub/EcoFeedPost';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';

export default function EcoHub() {
  const { posts, loading, hasMore, refresh, loadMore, toggleLike, createPost } = useEcoFeed();
  const [composing, setComposing] = useState(false);
  const [caption, setCaption] = useState('');
  const [posting, setPosting] = useState(false);
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaPreview, setMediaPreview] = useState<string | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);

  useEffect(() => {
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    observerRef.current?.disconnect();
    observerRef.current = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loading) void loadMore();
      },
      { threshold: 0.1 }
    );
    if (sentinelRef.current) observerRef.current.observe(sentinelRef.current);
    return () => observerRef.current?.disconnect();
  }, [hasMore, loading, loadMore]);

  const clearMedia = () => {
    if (mediaPreview) URL.revokeObjectURL(mediaPreview);
    setMediaFile(null);
    setMediaPreview(null);
  };

  const handleMediaSelected = (file: File) => {
    clearMedia();
    setMediaFile(file);
    setMediaPreview(URL.createObjectURL(file));
  };

  const handlePost = async () => {
    if (!caption.trim() && !mediaFile) return;
    setPosting(true);
    try {
      await createPost({
        caption: caption.trim(),
        postType: 'climate',
        mediaFile: mediaFile ?? undefined,
      });
      setCaption('');
      clearMedia();
      setComposing(false);
      toast.success('Shared with the EcoHub community!');
      void refresh();
    } catch {
      toast.error('Could not share post. Please try again.');
    } finally {
      setPosting(false);
    }
  };


  return (
    <div className="flex flex-col h-full bg-background">
      <header className="flex items-center justify-between px-4 py-3 border-b border-border/50 safe-top">
        <h1 className="text-lg font-bold text-foreground">EcoHub</h1>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void refresh()}
            className="p-2 rounded-xl hover:bg-muted transition-colors touch-manipulation active:scale-[0.97]"
            aria-label="Refresh feed"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => setComposing(true)}
            className="flex items-center gap-1.5 bg-primary text-primary-foreground text-sm font-semibold px-3 py-2 rounded-xl touch-manipulation active:scale-[0.97]"
          >
            <Plus className="w-4 h-4" />
            Post
          </button>
        </div>
      </header>

      {composing && (
        <div className="px-4 py-3 border-b border-border/50 bg-muted/30">
          <Textarea
            value={caption}
            onChange={(e) => setCaption(e.target.value.slice(0, 280))}
            placeholder="Share your climate action..."
            className="resize-none min-h-[80px] text-sm"
            autoFocus
          />

          {/* Hidden file input — opened natively by the <label> below.
              Keeping the click inside the user-gesture chain is required
              for iPad/iOS camera access. */}
          <input
            id="ecohub-post-photo"
            type="file"
            accept="image/*,video/*"
            capture="environment"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleMediaSelected(file);
              e.target.value = '';
            }}
          />

          {mediaPreview && (
            <div className="relative mt-2 inline-block">
              {mediaFile?.type.startsWith('video') ? (
                <video
                  src={mediaPreview}
                  className="max-h-40 rounded-lg"
                  muted
                  playsInline
                />
              ) : (
                <img
                  src={mediaPreview}
                  alt="Selected attachment preview"
                  className="max-h-40 rounded-lg object-cover"
                />
              )}
              <button
                type="button"
                onClick={clearMedia}
                className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-background border border-border flex items-center justify-center touch-manipulation active:scale-[0.97]"
                aria-label="Remove attachment"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="flex items-center justify-between mt-2">
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">{caption.length}/280</span>
              <label
                htmlFor="ecohub-post-photo"
                role="button"
                tabIndex={0}
                aria-label="Attach photo or video"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground px-2.5 py-1.5 rounded-lg border border-border bg-background cursor-pointer touch-manipulation active:scale-[0.97]"
                onClick={(e) => {
                  if (typeof navigator !== 'undefined' && (navigator as any).permissions?.query) {
                    (navigator as any).permissions
                      .query({ name: 'camera' as PermissionName })
                      .then((result: PermissionStatus) => {
                        if (result.state === 'denied') {
                          e.preventDefault();
                          toast.error('Enable camera access in Settings to attach photos.');
                        }
                      })
                      .catch(() => {});
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    document.getElementById('ecohub-post-photo')?.click();
                  }
                }}
              >
                <Camera className="w-3.5 h-3.5" />
                Photo
              </label>
            </div>
            <div className="flex gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setComposing(false);
                  setCaption('');
                  clearMedia();
                }}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handlePost}
                disabled={(!caption.trim() && !mediaFile) || posting}
              >
                {posting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Share'}
              </Button>
            </div>
          </div>
        </div>
      )}


      <div className="flex-1 overflow-y-auto overflow-x-hidden pb-[var(--page-bottom-space)]">
        {posts.length === 0 && !loading && (
          <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
            <p className="text-sm font-medium">No posts yet</p>
            <p className="text-xs mt-1">Be the first to share your climate action!</p>
          </div>
        )}
        {posts.map((post) => (
          <EcoFeedPost key={post.id} post={post} onLike={toggleLike} />
        ))}
        <div ref={sentinelRef} className="h-12 flex items-center justify-center">
          {loading && <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />}
        </div>
      </div>
    </div>
  );
}
