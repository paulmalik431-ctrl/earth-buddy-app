/**
 * ProjectSupportButton - Support button for individual project cards
 * 
 * Features:
 * - Shows interstitial ad before support
 * - Applies mining speed boost on success
 * - Available 24/7, repeatable anytime
 */

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Zap, Loader2 } from 'lucide-react';
import { adManager } from '@/services/adManager';
import { useMiningBoost } from '@/hooks/useMiningBoost';
import { toast } from 'sonner';

interface ProjectSupportButtonProps {
  projectId: string;
  projectTitle: string;
}

export const ProjectSupportButton = ({ projectId, projectTitle }: ProjectSupportButtonProps) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const { supportProject, boostStatus, formatTimeRemaining } = useMiningBoost();

  const handleSupport = async () => {
    if (isProcessing) return;
    
    setIsProcessing(true);
    
    try {
      // Step 1: Show interstitial ad (non-blocking)
      const adResult = await adManager.showAdForContext('project_action');
      
      // Step 2: Record support and apply boost (regardless of ad outcome)
      const success = await supportProject(projectId, adResult.shown);
      
      if (success) {
        // Success feedback is handled by the hook
      }
    } catch (err) {
      console.error('[ProjectSupportButton] Error:', err);
      toast.error('Something went wrong. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Button
      onClick={handleSupport}
      disabled={isProcessing}
      variant="eco"
      size="sm"
      className="w-full touch-manipulation active:scale-[0.97] transition-transform"
    >
      {isProcessing ? (
        <>
          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
          Processing...
        </>
      ) : (
        <>
          <Zap className="w-4 h-4 mr-2" />
          Support & Boost
          {boostStatus.active && (
            <span className="ml-2 text-xs opacity-80">
              ({formatTimeRemaining()})
            </span>
          )}
        </>
      )}
    </Button>
  );
};
