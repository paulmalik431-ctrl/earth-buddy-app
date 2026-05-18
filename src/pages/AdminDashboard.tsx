import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAdminCheck } from "@/hooks/useAdminCheck";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Shield, CheckCircle, XCircle, Clock, AlertCircle, ArrowLeft, UserCheck, Leaf } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { CarbonCreditsTab } from "@/components/admin/CarbonCreditsTab";

interface Withdrawal {
  id: string;
  user_id: string;
  amount: number;
  status: string;
  requested_at: string;
  processed_at: string | null;
  destination_wallet: string;
  transaction_hash: string | null;
  notes: string | null;
  profiles: {
    full_name: string | null;
    first_name: string | null;
  } | null;
}

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { isAdmin, isLoading } = useAdminCheck();
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  const [selectedWithdrawal, setSelectedWithdrawal] = useState<Withdrawal | null>(null);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [transactionHash, setTransactionHash] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isLoading && !isAdmin) {
      toast.error("Access denied — this section is for authorized personnel only.");
      navigate("/home");
    }
  }, [isAdmin, isLoading, navigate]);

  useEffect(() => {
    if (isAdmin) {
      fetchWithdrawals();
    }
  }, [isAdmin]);

  const fetchWithdrawals = async () => {
    try {
      // Fetch withdrawals
      const { data: withdrawalsData, error } = await supabase
        .from('withdrawals')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Fetch user profiles separately
      if (withdrawalsData && withdrawalsData.length > 0) {
        const userIds = withdrawalsData.map(w => w.user_id);
        const { data: profilesData } = await supabase
          .from('profiles')
          .select('id, full_name, first_name')
          .in('id', userIds);

        // Combine data
        const withdrawalsWithProfiles = withdrawalsData.map(w => ({
          ...w,
          profiles: profilesData?.find(p => p.id === w.user_id) || null
        }));

        setWithdrawals(withdrawalsWithProfiles);
      } else {
        setWithdrawals([]);
      }
    } catch (error) {
      console.error('Error fetching withdrawals:', error);
      toast.error("Failed to load withdrawals");
    }
  };

  const handleApprove = async () => {
    if (!selectedWithdrawal) return;

    setIsSubmitting(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const user = session?.user;
      if (!user) return;

      // Update withdrawal status
      const { error: updateError } = await supabase
        .from('withdrawals')
        .update({
          status: 'approved',
          processed_at: new Date().toISOString(),
          transaction_hash: transactionHash || null
        })
        .eq('id', selectedWithdrawal.id);

      if (updateError) throw updateError;

      // Log admin action
      await supabase.from('admin_actions').insert({
        performed_by: user.id,
        target_user: selectedWithdrawal.user_id,
        action_type: 'approve_withdrawal',
        details: {
          withdrawal_id: selectedWithdrawal.id,
          amount: selectedWithdrawal.amount,
          transaction_hash: transactionHash
        }
      });

      toast.success("Withdrawal approved successfully!");
      setShowApproveModal(false);
      setTransactionHash("");
      setSelectedWithdrawal(null);
      fetchWithdrawals();
    } catch (error) {
      console.error('Error approving withdrawal:', error);
      toast.error("Failed to approve withdrawal");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReject = async () => {
    if (!selectedWithdrawal) return;

    setIsSubmitting(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const user = session?.user;
      if (!user) return;

      // Update withdrawal status
      const { error: updateError } = await supabase
        .from('withdrawals')
        .update({
          status: 'rejected',
          processed_at: new Date().toISOString(),
          notes: rejectReason
        })
        .eq('id', selectedWithdrawal.id);

      if (updateError) throw updateError;

      // Log admin action
      await supabase.from('admin_actions').insert({
        performed_by: user.id,
        target_user: selectedWithdrawal.user_id,
        action_type: 'reject_withdrawal',
        details: {
          withdrawal_id: selectedWithdrawal.id,
          amount: selectedWithdrawal.amount,
          reason: rejectReason
        }
      });

      toast.success("Withdrawal rejected");
      setShowRejectModal(false);
      setRejectReason("");
      setSelectedWithdrawal(null);
      fetchWithdrawals();
    } catch (error) {
      console.error('Error rejecting withdrawal:', error);
      toast.error("Failed to reject withdrawal");
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const config = {
      pending: { color: "bg-yellow-500/10 text-yellow-500 border-yellow-500/20", icon: Clock },
      approved: { color: "bg-green-500/10 text-green-500 border-green-500/20", icon: CheckCircle },
      rejected: { color: "bg-red-500/10 text-red-500 border-red-500/20", icon: XCircle },
      processing: { color: "bg-blue-500/10 text-blue-500 border-blue-500/20", icon: AlertCircle }
    };
    
    const { color, icon: Icon } = config[status as keyof typeof config] || config.pending;
    
    return (
      <Badge className={`${color} flex items-center gap-1`}>
        <Icon className="w-3 h-3" />
        {status}
      </Badge>
    );
  };

  const getUserName = (withdrawal: Withdrawal) => {
    return withdrawal.profiles?.full_name || withdrawal.profiles?.first_name || 'Unknown User';
  };

  const pendingWithdrawals = withdrawals.filter(w => w.status === 'pending');
  const approvedWithdrawals = withdrawals.filter(w => w.status === 'approved');
  const rejectedWithdrawals = withdrawals.filter(w => w.status === 'rejected');

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#012E1A] to-[#001109] flex items-center justify-center">
        <div className="text-primary">Loading...</div>
      </div>
    );
  }

  if (!isAdmin) {
    return null;
  }

  return (
    <div className="flex-1 overflow-y-auto overflow-x-hidden bg-gradient-to-b from-[#012E1A] to-[#001109] pb-[var(--page-bottom-space)]">
      {/* Header */}
      <div className="sticky top-0 z-40 bg-card border-b border-primary/20 px-4 py-4">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/home')}
                className="flex items-center gap-2"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </Button>
              <div className="flex items-center gap-3">
                <Shield className="w-8 h-8 text-primary" />
                <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-primary-bright bg-clip-text text-transparent">
                  Admin Dashboard
                </h1>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/admin-controls')}
              className="flex items-center gap-2 border-primary/20 hover:bg-primary/10"
            >
              <UserCheck className="w-4 h-4" />
              Manage Users
            </Button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 py-6">
        <Tabs defaultValue="pending" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4 max-w-2xl">
            <TabsTrigger value="pending" className="relative">
              Pending
              {pendingWithdrawals.length > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-yellow-500 text-black text-xs rounded-full flex items-center justify-center">
                  {pendingWithdrawals.length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="approved">Approved</TabsTrigger>
            <TabsTrigger value="rejected">Rejected</TabsTrigger>
            <TabsTrigger value="carbon" className="flex items-center gap-1">
              <Leaf className="w-3.5 h-3.5" />
              Carbon
            </TabsTrigger>
          </TabsList>

          {/* Pending Withdrawals */}
          <TabsContent value="pending" className="space-y-4">
            {pendingWithdrawals.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center text-muted-foreground">
                  No pending withdrawal requests
                </CardContent>
              </Card>
            ) : (
              pendingWithdrawals.map((withdrawal) => (
                <Card key={withdrawal.id} className="border-primary/20 bg-gradient-to-r from-yellow-500/5 to-transparent">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <CardTitle className="text-lg">{getUserName(withdrawal)}</CardTitle>
                        <p className="text-sm text-muted-foreground">
                          Requested {format(new Date(withdrawal.requested_at), "dd MMM yyyy, HH:mm")}
                        </p>
                      </div>
                      {getStatusBadge(withdrawal.status)}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-muted-foreground">Amount</p>
                        <p className="text-xl font-bold text-primary">{withdrawal.amount.toFixed(6)} E-coins</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Destination</p>
                        <p className="font-mono text-xs truncate">{withdrawal.destination_wallet}</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        onClick={() => {
                          setSelectedWithdrawal(withdrawal);
                          setShowApproveModal(true);
                        }}
                        className="flex-1 bg-green-500 hover:bg-green-600"
                      >
                        <CheckCircle className="w-4 h-4 mr-2" />
                        Approve
                      </Button>
                      <Button
                        variant="destructive"
                        onClick={() => {
                          setSelectedWithdrawal(withdrawal);
                          setShowRejectModal(true);
                        }}
                        className="flex-1"
                      >
                        <XCircle className="w-4 h-4 mr-2" />
                        Reject
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          {/* Approved Withdrawals */}
          <TabsContent value="approved" className="space-y-4">
            {approvedWithdrawals.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center text-muted-foreground">
                  No approved withdrawals yet
                </CardContent>
              </Card>
            ) : (
              approvedWithdrawals.map((withdrawal) => (
                <Card key={withdrawal.id} className="border-green-500/20 bg-gradient-to-r from-green-500/5 to-transparent">
                  <CardContent className="py-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold">{getUserName(withdrawal)}</p>
                        <p className="text-sm text-muted-foreground">
                          Processed {withdrawal.processed_at && format(new Date(withdrawal.processed_at), "dd MMM yyyy")}
                        </p>
                      </div>
                      {getStatusBadge(withdrawal.status)}
                    </div>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-muted-foreground">Amount</p>
                        <p className="font-bold text-green-500">{withdrawal.amount.toFixed(6)} E-coins</p>
                      </div>
                      {withdrawal.transaction_hash && (
                        <div>
                          <p className="text-muted-foreground">TX Hash</p>
                          <p className="font-mono text-xs truncate">{withdrawal.transaction_hash}</p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          {/* Rejected Withdrawals */}
          <TabsContent value="rejected" className="space-y-4">
            {rejectedWithdrawals.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center text-muted-foreground">
                  No rejected withdrawals
                </CardContent>
              </Card>
            ) : (
              rejectedWithdrawals.map((withdrawal) => (
                <Card key={withdrawal.id} className="border-red-500/20 bg-gradient-to-r from-red-500/5 to-transparent">
                  <CardContent className="py-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold">{getUserName(withdrawal)}</p>
                        <p className="text-sm text-muted-foreground">
                          Rejected {withdrawal.processed_at && format(new Date(withdrawal.processed_at), "dd MMM yyyy")}
                        </p>
                      </div>
                      {getStatusBadge(withdrawal.status)}
                    </div>
                    <div className="space-y-2 text-sm">
                      <div>
                        <p className="text-muted-foreground">Amount</p>
                        <p className="font-bold">{withdrawal.amount.toFixed(6)} E-coins</p>
                      </div>
                      {withdrawal.notes && (
                        <div>
                          <p className="text-muted-foreground">Reason</p>
                          <p className="text-red-400">{withdrawal.notes}</p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          {/* Carbon Credits */}
          <TabsContent value="carbon">
            <CarbonCreditsTab />
          </TabsContent>
        </Tabs>
      </div>

      {/* Approve Modal */}
      <Dialog open={showApproveModal} onOpenChange={setShowApproveModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Approve Withdrawal</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {selectedWithdrawal && (
              <div className="bg-primary/10 border border-primary/20 rounded-lg p-4 space-y-2">
                <p className="text-sm text-muted-foreground">User</p>
                <p className="font-semibold">{getUserName(selectedWithdrawal)}</p>
                <p className="text-sm text-muted-foreground">Amount</p>
                <p className="text-2xl font-bold text-primary">{selectedWithdrawal.amount.toFixed(6)} E-coins</p>
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="txhash">Transaction Hash (Optional)</Label>
              <Input
                id="txhash"
                placeholder="Enter blockchain transaction hash"
                value={transactionHash}
                onChange={(e) => setTransactionHash(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Button
                onClick={handleApprove}
                disabled={isSubmitting}
                className="w-full bg-green-500 hover:bg-green-600"
              >
                {isSubmitting ? "Processing..." : "Confirm Approval"}
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setShowApproveModal(false);
                  setTransactionHash("");
                }}
                className="w-full"
              >
                Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Reject Modal */}
      <Dialog open={showRejectModal} onOpenChange={setShowRejectModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Reject Withdrawal</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {selectedWithdrawal && (
              <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4 space-y-2">
                <p className="text-sm text-muted-foreground">User</p>
                <p className="font-semibold">{getUserName(selectedWithdrawal)}</p>
                <p className="text-sm text-muted-foreground">Amount</p>
                <p className="text-2xl font-bold">{selectedWithdrawal.amount.toFixed(6)} E-coins</p>
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="reason">Reason for Rejection</Label>
              <Input
                id="reason"
                placeholder="Enter reason..."
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Button
                onClick={handleReject}
                disabled={isSubmitting || !rejectReason.trim()}
                variant="destructive"
                className="w-full"
              >
                {isSubmitting ? "Processing..." : "Confirm Rejection"}
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setShowRejectModal(false);
                  setRejectReason("");
                }}
                className="w-full"
              >
                Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminDashboard;
