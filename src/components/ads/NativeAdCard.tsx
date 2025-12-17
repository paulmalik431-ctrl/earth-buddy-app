import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ExternalLink } from 'lucide-react';

interface NativeAdCardProps {
  className?: string;
}

/**
 * Native-style Ad Card for Projects feed
 * Designed to match project card UI
 */
export const NativeAdCard = ({ className = '' }: NativeAdCardProps) => {
  // In production, this would pull from AdMob Native Advanced
  // For now, show a clean placeholder that matches the design
  
  const handleClick = () => {
    console.log('[NativeAd] Ad clicked');
    // In production, this triggers the ad click
  };

  return (
    <Card className={`group border-border/50 overflow-hidden ${className}`}>
      <div className="relative">
        {/* Ad image placeholder */}
        <div className="w-full h-48 bg-gradient-to-br from-muted/50 to-muted flex items-center justify-center">
          <div className="text-center space-y-2">
            <div className="w-16 h-16 rounded-xl bg-primary/10 flex items-center justify-center mx-auto">
              <span className="text-2xl">📱</span>
            </div>
            <p className="text-sm text-muted-foreground">Ad Space</p>
          </div>
        </div>
        
        {/* Sponsored badge */}
        <Badge 
          variant="secondary" 
          className="absolute top-3 right-3 bg-background/90 text-muted-foreground text-2xs"
        >
          Sponsored
        </Badge>
      </div>

      <CardContent className="p-4 space-y-3">
        <div className="space-y-1">
          <h3 className="font-semibold text-base">Eco-Friendly Product</h3>
          <p className="text-sm text-muted-foreground line-clamp-2">
            Discover sustainable solutions that help you reduce your carbon footprint.
          </p>
        </div>

        <Button 
          size="sm" 
          variant="outline"
          className="w-full"
          onClick={handleClick}
        >
          <ExternalLink className="w-4 h-4 mr-2" />
          Learn More
        </Button>
      </CardContent>
    </Card>
  );
};
