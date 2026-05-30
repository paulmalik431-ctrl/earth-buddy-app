-- EcoHub social feed tables
CREATE TABLE IF NOT EXISTS public.ecohub_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  post_type TEXT NOT NULL CHECK (post_type IN ('tree_planting','green_journey','climate','challenge')),
  caption TEXT CHECK (char_length(caption) <= 280),
  media_url TEXT,
  media_type TEXT NOT NULL DEFAULT 'none' CHECK (media_type IN ('image','video','none')),
  media_thumbnail_url TEXT,
  linked_action_id UUID,
  challenge_id UUID,
  likes_count INT NOT NULL DEFAULT 0,
  comments_count INT NOT NULL DEFAULT 0,
  is_visible BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS ecohub_posts_user_created ON public.ecohub_posts(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS ecohub_posts_created ON public.ecohub_posts(created_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.ecohub_posts TO authenticated;
GRANT ALL ON public.ecohub_posts TO service_role;

ALTER TABLE public.ecohub_posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Posts visible to all"
  ON public.ecohub_posts FOR SELECT TO authenticated
  USING (is_visible = true);
CREATE POLICY "Users create own posts"
  ON public.ecohub_posts FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own posts"
  ON public.ecohub_posts FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.ecohub_likes (
  post_id UUID NOT NULL REFERENCES public.ecohub_posts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (post_id, user_id)
);

GRANT SELECT, INSERT, DELETE ON public.ecohub_likes TO authenticated;
GRANT ALL ON public.ecohub_likes TO service_role;

ALTER TABLE public.ecohub_likes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Likes visible to all"
  ON public.ecohub_likes FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can like"
  ON public.ecohub_likes FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users unlike own likes"
  ON public.ecohub_likes FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.ecohub_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES public.ecohub_posts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  body TEXT NOT NULL CHECK (char_length(body) <= 140),
  is_visible BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS ecohub_comments_post ON public.ecohub_comments(post_id, created_at);

GRANT SELECT, INSERT, DELETE ON public.ecohub_comments TO authenticated;
GRANT ALL ON public.ecohub_comments TO service_role;

ALTER TABLE public.ecohub_comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Comments visible to all"
  ON public.ecohub_comments FOR SELECT TO authenticated
  USING (is_visible = true);
CREATE POLICY "Authenticated users can comment"
  ON public.ecohub_comments FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own comments"
  ON public.ecohub_comments FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.ecohub_follows (
  follower_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  following_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (follower_id, following_id)
);

GRANT SELECT, INSERT, DELETE ON public.ecohub_follows TO authenticated;
GRANT ALL ON public.ecohub_follows TO service_role;

ALTER TABLE public.ecohub_follows ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Follows visible to all"
  ON public.ecohub_follows FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users manage own follows"
  ON public.ecohub_follows FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = follower_id);
CREATE POLICY "Users unfollow"
  ON public.ecohub_follows FOR DELETE TO authenticated
  USING (auth.uid() = follower_id);

-- Triggers to keep counts in sync
CREATE OR REPLACE FUNCTION public.ecohub_likes_count_trigger()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.ecohub_posts SET likes_count = likes_count + 1 WHERE id = NEW.post_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.ecohub_posts SET likes_count = GREATEST(0, likes_count - 1) WHERE id = OLD.post_id;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS ecohub_likes_count ON public.ecohub_likes;
CREATE TRIGGER ecohub_likes_count
AFTER INSERT OR DELETE ON public.ecohub_likes
FOR EACH ROW EXECUTE FUNCTION public.ecohub_likes_count_trigger();

CREATE OR REPLACE FUNCTION public.ecohub_comments_count_trigger()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.ecohub_posts SET comments_count = comments_count + 1 WHERE id = NEW.post_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.ecohub_posts SET comments_count = GREATEST(0, comments_count - 1) WHERE id = OLD.post_id;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS ecohub_comments_count ON public.ecohub_comments;
CREATE TRIGGER ecohub_comments_count
AFTER INSERT OR DELETE ON public.ecohub_comments
FOR EACH ROW EXECUTE FUNCTION public.ecohub_comments_count_trigger();

-- Storage bucket for EcoHub media
INSERT INTO storage.buckets (id, name, public)
VALUES ('ecohub-media', 'ecohub-media', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "EcoHub media readable by authenticated"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'ecohub-media');

CREATE POLICY "EcoHub media users upload own folder"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'ecohub-media' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "EcoHub media users update own folder"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'ecohub-media' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "EcoHub media users delete own folder"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'ecohub-media' AND auth.uid()::text = (storage.foldername(name))[1]);