-- Create users table for extended user profiles
CREATE TABLE public.users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text,
  email text,
  phone text,
  wallet_address text,
  level integer DEFAULT 1,
  reputation_score numeric DEFAULT 0,
  created_at timestamp with time zone DEFAULT now()
);

-- Create gigs table for climate tasks
CREATE TABLE public.gigs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  title text NOT NULL,
  description text NOT NULL,
  reward_min numeric NOT NULL,
  reward_max numeric NOT NULL,
  active boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT now()
);

-- Create submissions table
CREATE TABLE public.submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  gig_id uuid REFERENCES public.gigs(id) NOT NULL,
  user_id uuid NOT NULL,
  status text NOT NULL DEFAULT 'Draft' CHECK (status IN ('Draft', 'Submitted', 'Needs Fix', 'Approved', 'Rejected', 'Paid')),
  location_geojson jsonb,
  started_at timestamp with time zone DEFAULT now(),
  submitted_at timestamp with time zone,
  impact_value numeric,
  quality_score numeric,
  reward_assigned numeric,
  notes_user text,
  notes_editor text,
  metadata jsonb,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Create assets table for media files
CREATE TABLE public.assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id uuid REFERENCES public.submissions(id) NOT NULL,
  type text NOT NULL CHECK (type IN ('photo', 'video', 'audio', 'document')),
  uri text NOT NULL,
  width integer,
  height integer,
  exif_json jsonb,
  created_at timestamp with time zone DEFAULT now()
);

-- Create reviews table
CREATE TABLE public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id uuid REFERENCES public.submissions(id) NOT NULL,
  editor_id uuid NOT NULL,
  decision text NOT NULL CHECK (decision IN ('Approved', 'Rejected', 'Needs Fix')),
  comments text,
  created_at timestamp with time zone DEFAULT now()
);

-- Create payouts table
CREATE TABLE public.payouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id uuid REFERENCES public.submissions(id) NOT NULL,
  user_id uuid NOT NULL,
  amount numeric NOT NULL,
  tx_hash text,
  status text NOT NULL DEFAULT 'Queued' CHECK (status IN ('Queued', 'Sent', 'Failed')),
  created_at timestamp with time zone DEFAULT now()
);

-- Create sensors table for IoT data
CREATE TABLE public.sensors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id uuid REFERENCES public.submissions(id) NOT NULL,
  reading_type text NOT NULL CHECK (reading_type IN ('temperature', 'speed', 'distance')),
  value numeric NOT NULL,
  unit text NOT NULL,
  recorded_at timestamp with time zone DEFAULT now(),
  source text NOT NULL CHECK (source IN ('internal', 'bluetooth'))
);

-- Enable RLS on all tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gigs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sensors ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can manage their own profile" ON public.users
FOR ALL USING (auth.uid()::text = id::text);

CREATE POLICY "Gigs are viewable by everyone" ON public.gigs
FOR SELECT USING (active = true);

CREATE POLICY "Users can manage their submissions" ON public.submissions
FOR ALL USING (auth.uid()::text = user_id::text);

CREATE POLICY "Users can view assets for their submissions" ON public.assets
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.submissions s 
    WHERE s.id = submission_id AND auth.uid()::text = s.user_id::text
  )
);

CREATE POLICY "Users can insert assets for their submissions" ON public.assets
FOR INSERT WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.submissions s 
    WHERE s.id = submission_id AND auth.uid()::text = s.user_id::text
  )
);

CREATE POLICY "Users can view reviews for their submissions" ON public.reviews
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.submissions s 
    WHERE s.id = submission_id AND auth.uid()::text = s.user_id::text
  )
);

CREATE POLICY "Users can view their payouts" ON public.payouts
FOR SELECT USING (auth.uid()::text = user_id::text);

CREATE POLICY "Users can view sensors for their submissions" ON public.sensors
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.submissions s 
    WHERE s.id = submission_id AND auth.uid()::text = s.user_id::text
  )
);

CREATE POLICY "Users can insert sensors for their submissions" ON public.sensors
FOR INSERT WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.submissions s 
    WHERE s.id = submission_id AND auth.uid()::text = s.user_id::text
  )
);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add updated_at trigger to submissions
CREATE TRIGGER update_submissions_updated_at
  BEFORE UPDATE ON public.submissions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Seed gigs data
INSERT INTO public.gigs (slug, title, description, reward_min, reward_max) VALUES
('climate-story', 'Climate Story Micro Journalism', 'Write compelling climate stories with proper sourcing and location verification', 5, 15),
('heat-transect', 'Urban Heat Island Transects', 'Measure temperature variations across urban areas using calibrated sensors', 2, 4),
('transit-count', 'Public Transport Usage Counts', 'Count passenger boardings and alightings at transit stops during peak hours', 3, 3),
('clean-cooking', 'Clean Cooking Adoption Checks', 'Verify household adoption of clean cooking technologies with proof and consent', 2, 2);