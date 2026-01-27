import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  FileText, 
  Thermometer, 
  Bus, 
  Flame,
  TrendingUp,
  DollarSign,
  ArrowLeft
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { BannerAdSlot } from "@/components/ads/BannerAdSlot";
import { BottomNav } from "@/components/BottomNav";

interface Gig {
  id: string;
  slug: string;
  title: string;
  description: string;
  reward_min: number;
  reward_max: number;
  active: boolean;
}

interface UserEarnings {
  totalApproved: number;
  totalPaid: number;
  pendingSubmissions: number;
}

const ClimateGigs = () => {
  const navigate = useNavigate();
  const [gigs, setGigs] = useState<Gig[]>([]);
  const [earnings, setEarnings] = useState<UserEarnings>({
    totalApproved: 0,
    totalPaid: 0,
    pendingSubmissions: 0
  });
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);

  const gigIcons = {
    'climate-story': FileText,
    'heat-transect': Thermometer,
    'transit-count': Bus,
    'clean-cooking': Flame
  };

  const gigSubtitles = {
    'climate-story': 'Micro journalism with verified sources',
    'heat-transect': 'Urban temperature measurement routes',
    'transit-count': 'Peak hour passenger counting',
    'clean-cooking': 'Household adoption verification'
  };

  useEffect(() => {
    // Get authenticated user first
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error('Please sign in to view climate gigs');
        navigate('/auth');
        return;
      }
      setUserId(user.id);
    };
    
    getUser();
  }, [navigate]);

  useEffect(() => {
    if (userId) {
      fetchGigs();
      fetchEarnings();
    }
    
    // SEO
    document.title = "Climate Gigs - Earn Ecoin for Climate Action | Eco App";
    const desc = "Complete paid climate action tasks including story writing, temperature tracking, transit counts, and clean cooking verification.";
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'description');
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', desc);
  }, [userId]);

  const fetchGigs = async () => {
    try {
      const { data, error } = await supabase
        .from('gigs')
        .select('*')
        .eq('active', true)
        .order('created_at', { ascending: true });

      if (error) throw error;
      setGigs(data || []);
    } catch (error) {
      console.error('Error fetching gigs:', error);
      toast.error('Failed to load climate gigs');
    }
  };

  const fetchEarnings = async () => {
    if (!userId) return;

    try {
      // Fetch submissions with rewards
      const { data: submissions, error: submissionsError } = await supabase
        .from('submissions')
        .select('status, reward_assigned')
        .eq('user_id', userId);

      if (submissionsError) throw submissionsError;

      // Fetch total paid from payouts
      const { data: payouts, error: payoutsError } = await supabase
        .from('payouts')
        .select('amount')
        .eq('user_id', userId)
        .eq('status', 'Sent');

      if (payoutsError) throw payoutsError;

      const totalApproved = submissions
        ?.filter(s => s.status === 'Approved' && s.reward_assigned)
        .reduce((sum, s) => sum + (s.reward_assigned || 0), 0) || 0;

      const totalPaid = payouts
        ?.reduce((sum, p) => sum + (p.amount || 0), 0) || 0;

      const pendingSubmissions = submissions
        ?.filter(s => ['Submitted', 'Needs Fix'].includes(s.status)).length || 0;

      setEarnings({ totalApproved, totalPaid, pendingSubmissions });
    } catch (error) {
      console.error('Error fetching earnings:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleStartGig = (gig: Gig) => {
    // For now, show a coming soon message with task details
    toast.info(`Starting ${gig.title} - Implementation coming soon!`);
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <header className="bg-card border-b border-border sticky top-0 z-50">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between py-4">
            <div className="flex items-center space-x-4">
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => navigate('/home')}
                className="p-2"
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <div>
                <h1 className="text-xl font-bold text-foreground">Climate Gigs</h1>
                <p className="text-sm text-muted-foreground">Earn Ecoin for climate action</p>
              </div>
            </div>

            {/* Earnings Widget */}
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <div className="text-sm font-semibold text-primary">
                  {earnings.totalApproved.toFixed(1)} Ecoin
                </div>
                <div className="text-xs text-muted-foreground">Approved</div>
              </div>
              <div className="text-right">
                <div className="text-sm font-semibold text-blue-600">
                  {earnings.totalPaid.toFixed(1)} Ecoin  
                </div>
                <div className="text-xs text-muted-foreground">Paid</div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* My Submissions and Earnings Summary */}
      <section className="py-4 bg-gradient-to-r from-primary/5 to-secondary/5">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-3 gap-4 text-center">
            <div className="space-y-1">
              <div className="text-lg font-bold text-primary">
                {earnings.pendingSubmissions}
              </div>
              <div className="text-xs text-muted-foreground">Pending Review</div>
            </div>
            <div className="space-y-1">
              <div className="text-lg font-bold text-green-600">
                {earnings.totalApproved.toFixed(1)}
              </div>
              <div className="text-xs text-muted-foreground">Ecoin Earned</div>
            </div>
            <div className="space-y-1">
              <div className="text-lg font-bold text-blue-600">
                {earnings.totalPaid.toFixed(1)}
              </div>
              <div className="text-xs text-muted-foreground">Ecoin Paid</div>
            </div>
          </div>
        </div>
      </section>

      {/* Available Gigs */}
      <main className="py-6">
        <div className="container mx-auto px-4">
          <div className="mb-6">
            <h2 className="text-lg font-bold text-foreground mb-2">Available Tasks</h2>
            <p className="text-sm text-muted-foreground">
              Complete climate action tasks and earn Ecoin rewards
            </p>
          </div>

          {loading ? (
            <div className="text-center py-8">
              <div className="text-muted-foreground">Loading climate gigs...</div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              {gigs.map((gig) => {
                const IconComponent = gigIcons[gig.slug as keyof typeof gigIcons];
                const subtitle = gigSubtitles[gig.slug as keyof typeof gigSubtitles];

                return (
                  <Card key={gig.id} className="hover:shadow-md transition-shadow">
                    <CardHeader className="pb-3">
                      <div className="flex items-center space-x-3 mb-2">
                        <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                          {IconComponent && <IconComponent className="w-5 h-5 text-primary" />}
                        </div>
                        <div className="flex-1">
                          <Badge variant="secondary" className="text-xs">
                            {gig.reward_min === gig.reward_max 
                              ? `${gig.reward_min} Ecoin`
                              : `${gig.reward_min}-${gig.reward_max} Ecoin`
                            }
                          </Badge>
                        </div>
                      </div>
                      <CardTitle className="text-sm font-semibold leading-tight">
                        {gig.title}
                      </CardTitle>
                      <p className="text-xs text-muted-foreground">
                        {subtitle}
                      </p>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <Button 
                        onClick={() => handleStartGig(gig)}
                        size="sm"
                        className="w-full"
                        variant="eco"
                      >
                        Start Task
                      </Button>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}

          {/* Coming Soon Features */}
          <div className="mt-8 p-4 bg-muted/30 rounded-lg">
            <div className="flex items-center space-x-2 mb-2">
              <TrendingUp className="w-4 h-4 text-primary" />
              <h3 className="text-sm font-semibold">Coming Soon</h3>
            </div>
            <ul className="text-xs text-muted-foreground space-y-1">
              <li>• Real-time location tracking and validation</li>
              <li>• Photo capture with EXIF and GPS verification</li>
              <li>• Bluetooth sensor integration</li>
              <li>• Offline submission support</li>
              <li>• Editor review and quality scoring system</li>
              <li>• Automated Ecoin payouts to wallet</li>
            </ul>
          </div>
        </div>
      </main>

      {/* Banner ad above bottom nav */}
      <BannerAdSlot className="fixed bottom-16 left-0 right-0 z-30" />
      
      <BottomNav />
    </div>
  );
};

export default ClimateGigs;