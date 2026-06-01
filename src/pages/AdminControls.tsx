import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAdminCheck } from "@/hooks/useAdminCheck";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Shield, UserCheck, UserMinus, Search, ArrowLeft, History } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

interface UserProfile {
  id: string;
  full_name: string | null;
  first_name: string | null;
  created_at: string;
  roles: { role: string }[];
}

interface AdminAction {
  id: string;
  action_type: string;
  created_at: string;
  details: any;
  target_profiles: {
    full_name: string | null;
    first_name: string | null;
  } | null;
  performer_profiles: {
    full_name: string | null;
    first_name: string | null;
  } | null;
}

const AdminControls = () => {
  const navigate = useNavigate();
  const { isAdmin, isLoading } = useAdminCheck();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<UserProfile[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [adminActions, setAdminActions] = useState<AdminAction[]>([]);
  const [isUpdating, setIsUpdating] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoading && !isAdmin) {
      toast.error("Access denied — this section is for authorized personnel only.");
      navigate("/home");
    }
  }, [isAdmin, isLoading, navigate]);

  useEffect(() => {
    if (isAdmin) {
      fetchUsers();
      fetchAdminActions();
    }
  }, [isAdmin]);

  useEffect(() => {
    if (searchTerm.trim() === "") {
      setFilteredUsers(users);
    } else {
      const term = searchTerm.toLowerCase();
      setFilteredUsers(
        users.filter(user => {
          const name = (user.full_name || user.first_name || "").toLowerCase();
          return name.includes(term) || user.id.includes(term);
        })
      );
    }
  }, [searchTerm, users]);

  const fetchUsers = async () => {
    try {
      // Fetch all profiles
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('id, full_name, first_name, created_at')
        .order('created_at', { ascending: false });

      if (profilesError) throw profilesError;

      // Fetch user roles
      const { data: rolesData, error: rolesError } = await supabase
        .from('user_roles')
        .select('user_id, role');

      if (rolesError) throw rolesError;

      // Combine data
      const usersWithRoles = (profilesData || []).map(profile => ({
        ...profile,
        roles: (rolesData || []).filter(r => r.user_id === profile.id).map(r => ({ role: r.role }))
      }));

      setUsers(usersWithRoles);
      setFilteredUsers(usersWithRoles);
    } catch (error) {
      console.error('Error fetching users:', error);
      toast.error("Failed to load users");
    }
  };

  const fetchAdminActions = async () => {
    try {
      // Fetch admin actions
      const { data: actionsData, error } = await supabase
        .from('admin_actions')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;

      // Fetch profiles for target and performer users
      if (actionsData && actionsData.length > 0) {
        const userIds = [
          ...actionsData.map(a => a.target_user),
          ...actionsData.map(a => a.performed_by)
        ].filter(Boolean);

        const { data: profilesData } = await supabase
          .from('profiles')
          .select('id, full_name, first_name')
          .in('id', userIds);

        // Combine data
        const actionsWithProfiles = actionsData.map(action => ({
          ...action,
          target_profiles: profilesData?.find(p => p.id === action.target_user) || null,
          performer_profiles: profilesData?.find(p => p.id === action.performed_by) || null
        }));

        setAdminActions(actionsWithProfiles);
      }
    } catch (error) {
      console.error('Error fetching admin actions:', error);
    }
  };

  const hasRole = (user: UserProfile, role: string) => {
    return user.roles.some(r => r.role === role);
  };

  const handleGrantAdmin = async (userId: string) => {
    setIsUpdating(userId);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const user = session?.user;
      if (!user) return;

      // Insert admin role
      const { error: roleError } = await supabase
        .from('user_roles')
        .insert({ user_id: userId, role: 'admin' });

      if (roleError) throw roleError;

      // Log action
      await supabase.from('admin_actions').insert({
        performed_by: user.id,
        target_user: userId,
        action_type: 'grant_admin',
        details: { role: 'admin' }
      });

      toast.success("Admin privileges granted successfully!");
      fetchUsers();
      fetchAdminActions();
    } catch (error: any) {
      console.error('Error granting admin:', error);
      if (error?.code === '23505') {
        toast.error("User already has admin role");
      } else {
        toast.error("Failed to grant admin privileges");
      }
    } finally {
      setIsUpdating(null);
    }
  };

  const handleRevokeAdmin = async (userId: string) => {
    setIsUpdating(userId);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const user = session?.user;
      if (!user) return;

      if (user.id === userId) {
        toast.error("You cannot revoke your own admin privileges");
        setIsUpdating(null);
        return;
      }

      // Delete admin role
      const { error: roleError } = await supabase
        .from('user_roles')
        .delete()
        .eq('user_id', userId)
        .eq('role', 'admin');

      if (roleError) throw roleError;

      // Log action
      await supabase.from('admin_actions').insert({
        performed_by: user.id,
        target_user: userId,
        action_type: 'revoke_admin',
        details: { role: 'admin' }
      });

      toast.success("Admin privileges revoked");
      fetchUsers();
      fetchAdminActions();
    } catch (error) {
      console.error('Error revoking admin:', error);
      toast.error("Failed to revoke admin privileges");
    } finally {
      setIsUpdating(null);
    }
  };

  const getUserName = (profile: { full_name: string | null; first_name: string | null } | null) => {
    return profile?.full_name || profile?.first_name || 'Unknown User';
  };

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
      <div className="sticky top-0 z-40 bg-card/95 backdrop-blur-sm border-b border-primary/20 px-4 py-4">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/admin')}
              className="flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </Button>
            <div className="flex items-center gap-3">
              <Shield className="w-8 h-8 text-primary animate-pulse" />
              <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-primary-bright bg-clip-text text-transparent">
                Admin Controls
              </h1>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        {/* User Management */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-primary" />
                User Management
              </span>
              <Badge variant="outline" className="text-muted-foreground">
                {users.length} users
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Search Box */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search by name or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Users List */}
            <div className="space-y-3">
              {filteredUsers.length === 0 ? (
                <p className="text-center py-8 text-muted-foreground">No users found</p>
              ) : (
                filteredUsers.map((user) => (
                  <div
                    key={user.id}
                    className="flex items-center justify-between p-4 bg-muted/20 rounded-lg border border-border hover:border-primary/30 transition-colors"
                  >
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold">
                          {user.full_name || user.first_name || 'Unnamed User'}
                        </p>
                        {hasRole(user, 'admin') && (
                          <Badge className="bg-primary/20 text-primary border-primary/20 animate-pulse">
                            Admin
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground font-mono">{user.id}</p>
                      <p className="text-xs text-muted-foreground">
                        Joined {format(new Date(user.created_at), "dd MMM yyyy")}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      {hasRole(user, 'admin') ? (
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleRevokeAdmin(user.id)}
                          disabled={isUpdating === user.id}
                        >
                          <UserMinus className="w-4 h-4 mr-1" />
                          {isUpdating === user.id ? "Processing..." : "Revoke Admin"}
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          onClick={() => handleGrantAdmin(user.id)}
                          disabled={isUpdating === user.id}
                          className="bg-primary hover:bg-primary/90"
                        >
                          <UserCheck className="w-4 h-4 mr-1" />
                          {isUpdating === user.id ? "Processing..." : "Grant Admin"}
                        </Button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Activity Log */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <History className="w-5 h-5 text-primary" />
              Activity Log
            </CardTitle>
          </CardHeader>
          <CardContent>
            {adminActions.length === 0 ? (
              <p className="text-center py-8 text-muted-foreground">No activity yet</p>
            ) : (
              <div className="space-y-3">
                {adminActions.map((action) => (
                  <div
                    key={action.id}
                    className="p-3 bg-muted/20 rounded-lg border border-border text-sm"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <p className="font-semibold capitalize text-primary">
                        {action.action_type.replace(/_/g, ' ')}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(action.created_at), "dd MMM, HH:mm")}
                      </p>
                    </div>
                    <div className="text-xs text-muted-foreground space-y-1">
                      <p>
                        By: <span className="text-foreground">{getUserName(action.performer_profiles)}</span>
                      </p>
                      {action.target_profiles && (
                        <p>
                          Target: <span className="text-foreground">{getUserName(action.target_profiles)}</span>
                        </p>
                      )}
                      {action.details && (
                        <p className="font-mono text-xs">
                          Details: {JSON.stringify(action.details)}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AdminControls;
