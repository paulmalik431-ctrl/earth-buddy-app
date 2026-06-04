import { memo, useState } from 'react';
import { Heart, MessageCircle, Share2, TreePine, Footprints, Bus, Leaf } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { EcoPost } from '@/hooks/useEcoFeed';

const POST_TYPE_CONFIG = {
  tree_planting: { icon: TreePine, label: 'Tree Planted', color: 'text-green-500', bg: 'bg-green-500/10' },
  green_journey: { icon: Bus, label: 'Green Journey', color: 'text-blue-500', bg: 'bg-blue-500/10' },
  climate: { icon: Leaf, label: 'Climate Action', color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
  challenge: { icon: Footprints, label: 'Challenge', color: 'text-amber-500', bg: 'bg-amber-500/10' },
} as const;

interface EcoFeedPostProps {
  post: EcoPost;
  onLike: (postId: string) => void;
}

export const EcoFeedPost = memo(({ post, onLike }: EcoFeedPostProps) => {
  const config = POST_TYPE_CONFIG[post.post_type];
  const Icon = config.icon;
  const [imgError, setImgError] = useState(false);

  const handleShare = async () => {
    try {
      await navigator.share?.({
        title: 'Eco App — Climate Action',
        text: post.caption ?? 'Check out this climate action!',
        url: `https://e-coin.live/post/${post.id}`,
      });
    } catch {
      /* user cancelled */
    }
  };

  return (
    <article className="feed-enter border-b border-border/50 px-4 py-3">
      <header className="flex items-center gap-3 mb-2">
        <div className="w-9 h-9 rounded-full bg-muted flex items-center justify-center text-[11px] font-bold text-foreground overflow-hidden">
          {post.author_avatar_url ? (
            <img src={post.author_avatar_url} alt="" className="w-full h-full object-cover" />
          ) : (
            post.author_username.slice(0, 2).toUpperCase()
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-foreground truncate">{post.author_username}</p>
          <p className="text-[10px] text-muted-foreground">
            {new Date(post.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
          </p>
        </div>
        <div className={cn('flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-semibold', config.bg, config.color)}>
          <Icon className="w-3 h-3" />
          {config.label}
        </div>
      </header>

      {post.media_url && post.media_type === 'image' && (
        <div className="rounded-2xl overflow-hidden mb-2 bg-muted w-full aspect-[4/3]">
          {imgError ? (
            <div className="w-full h-full flex flex-col items-center justify-center bg-muted text-muted-foreground gap-2">
              <div className="w-10 h-10 rounded-full bg-green-500/10 flex items-center justify-center">
                <TreePine className="w-5 h-5 text-green-500" />
              </div>
              <p className="text-xs">Tree planting photo</p>
            </div>
          ) : (
            <img
              src={post.media_url}
              alt="Climate action"
              className="w-full h-full object-cover"
              loading="lazy"
              onError={() => setImgError(true)}
            />
          )}
        </div>
      )}

      {post.caption && (
        <p className="text-sm text-foreground leading-snug mb-2 whitespace-pre-wrap">{post.caption}</p>
      )}

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onLike(post.id)}
          className={cn(
            'flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium touch-manipulation active:scale-[0.97] transition-all',
            post.is_liked_by_me ? 'text-red-500 bg-red-500/10' : 'text-muted-foreground hover:bg-muted'
          )}
        >
          <Heart className={cn('w-4 h-4', post.is_liked_by_me && 'fill-current')} />
          {post.likes_count > 0 && <span>{post.likes_count}</span>}
        </button>
        <button
          type="button"
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium text-muted-foreground hover:bg-muted touch-manipulation active:scale-[0.97]"
        >
          <MessageCircle className="w-4 h-4" />
          {post.comments_count > 0 && <span>{post.comments_count}</span>}
        </button>
        <button
          type="button"
          onClick={handleShare}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium text-muted-foreground hover:bg-muted touch-manipulation active:scale-[0.97] ml-auto"
        >
          <Share2 className="w-4 h-4" />
        </button>
      </div>
    </article>
  );
});
EcoFeedPost.displayName = 'EcoFeedPost';
