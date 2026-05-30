import { useState, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuthSession } from './useAuthSession';

const PAGE_SIZE = 20;

export interface EcoPost {
  id: string;
  user_id: string;
  post_type: 'tree_planting' | 'green_journey' | 'climate' | 'challenge';
  caption: string | null;
  media_url: string | null;
  media_type: 'image' | 'video' | 'none';
  media_thumbnail_url: string | null;
  likes_count: number;
  comments_count: number;
  created_at: string;
  author_username: string;
  author_avatar_url: string | null;
  is_liked_by_me: boolean;
}

export function useEcoFeed() {
  const { userId } = useAuthSession();
  const [posts, setPosts] = useState<EcoPost[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const cursorRef = useRef<string | null>(null);

  const fetchPage = useCallback(
    async (reset = false) => {
      if (loading) return;
      setLoading(true);
      try {
        let query = supabase
          .from('ecohub_posts')
          .select(
            'id, user_id, post_type, caption, media_url, media_type, media_thumbnail_url, likes_count, comments_count, created_at, profiles!ecohub_posts_user_id_fkey (username, avatar_url)'
          )
          .eq('is_visible', true)
          .order('created_at', { ascending: false })
          .limit(PAGE_SIZE);

        if (!reset && cursorRef.current) {
          query = query.lt('created_at', cursorRef.current);
        }

        const { data, error } = await query;
        if (error) throw error;

        let likedIds = new Set<string>();
        if (userId && data?.length) {
          const ids = data.map((p: any) => p.id);
          const { data: likes } = await supabase
            .from('ecohub_likes')
            .select('post_id')
            .eq('user_id', userId)
            .in('post_id', ids);
          likedIds = new Set(likes?.map((l: any) => l.post_id) ?? []);
        }

        const mapped: EcoPost[] = (data ?? []).map((p: any) => ({
          id: p.id,
          user_id: p.user_id,
          post_type: p.post_type,
          caption: p.caption,
          media_url: p.media_url,
          media_type: p.media_type,
          media_thumbnail_url: p.media_thumbnail_url,
          likes_count: p.likes_count,
          comments_count: p.comments_count,
          created_at: p.created_at,
          author_username: p.profiles?.username ?? 'EcoUser',
          author_avatar_url: p.profiles?.avatar_url ?? null,
          is_liked_by_me: likedIds.has(p.id),
        }));

        if (reset) {
          setPosts(mapped);
        } else {
          setPosts((prev) => [...prev, ...mapped]);
        }
        if (mapped.length > 0) {
          cursorRef.current = mapped[mapped.length - 1].created_at;
        }
        setHasMore((data?.length ?? 0) === PAGE_SIZE);
      } catch (e) {
        console.error('[EcoFeed]', e);
      } finally {
        setLoading(false);
      }
    },
    [loading, userId]
  );

  const refresh = useCallback(() => {
    cursorRef.current = null;
    return fetchPage(true);
  }, [fetchPage]);

  const loadMore = useCallback(() => fetchPage(false), [fetchPage]);

  const toggleLike = useCallback(
    async (postId: string) => {
      if (!userId) return;
      const post = posts.find((p) => p.id === postId);
      if (!post) return;

      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? {
                ...p,
                is_liked_by_me: !p.is_liked_by_me,
                likes_count: p.is_liked_by_me ? p.likes_count - 1 : p.likes_count + 1,
              }
            : p
        )
      );

      try {
        if (post.is_liked_by_me) {
          await supabase.from('ecohub_likes').delete().match({ post_id: postId, user_id: userId });
        } else {
          await supabase.from('ecohub_likes').insert({ post_id: postId, user_id: userId });
        }
      } catch {
        setPosts((prev) => prev.map((p) => (p.id === postId ? post : p)));
      }
    },
    [posts, userId]
  );

  const createPost = useCallback(
    async (params: {
      caption?: string;
      mediaFile?: File;
      postType?: EcoPost['post_type'];
      linkedActionId?: string;
    }) => {
      if (!userId) throw new Error('Not authenticated');

      let mediaUrl: string | null = null;
      let mediaThumbnailUrl: string | null = null;
      let mediaType: 'image' | 'video' | 'none' = 'none';

      if (params.mediaFile) {
        const ext = params.mediaFile.name.split('.').pop() || 'jpg';
        const path = `${userId}/${Date.now()}.${ext}`;
        mediaType = params.mediaFile.type.startsWith('video') ? 'video' : 'image';

        const { error: upErr } = await supabase.storage
          .from('ecohub-media')
          .upload(path, params.mediaFile, {
            contentType: params.mediaFile.type,
            upsert: false,
          });
        if (upErr) throw upErr;

        const { data: signed } = await supabase.storage
          .from('ecohub-media')
          .createSignedUrl(path, 60 * 60 * 24 * 365);
        mediaUrl = signed?.signedUrl ?? null;
        mediaThumbnailUrl = mediaType === 'image' ? mediaUrl : null;
      }

      const { data, error } = await supabase
        .from('ecohub_posts')
        .insert({
          user_id: userId,
          post_type: params.postType ?? 'climate',
          caption: params.caption ?? null,
          media_url: mediaUrl,
          media_type: mediaType,
          media_thumbnail_url: mediaThumbnailUrl,
          linked_action_id: params.linkedActionId ?? null,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    [userId]
  );

  return { posts, loading, hasMore, refresh, loadMore, toggleLike, createPost };
}
