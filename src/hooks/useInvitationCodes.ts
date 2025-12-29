import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { toast } from 'sonner';
import type { Database } from '@/integrations/supabase/types';

type AppRole = Database['public']['Enums']['app_role'];

export interface InvitationCode {
  id: string;
  code: string;
  role: AppRole;
  created_by: string;
  used_by: string | null;
  used_at: string | null;
  expires_at: string | null;
  is_active: boolean;
  created_at: string;
}

function generateCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

export function useInvitationCodes() {
  const { profile } = useAuth();

  return useQuery({
    queryKey: ['invitation-codes'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('invitation_codes')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as InvitationCode[];
    },
    enabled: !!profile && profile.role === 'admin',
  });
}

export function useCreateInvitationCode() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      role,
      expiresInDays,
    }: {
      role: AppRole;
      expiresInDays?: number;
    }) => {
      if (!user?.id) throw new Error('לא מחובר');

      const code = generateCode();
      const expiresAt = expiresInDays
        ? new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000).toISOString()
        : null;

      const { data, error } = await supabase
        .from('invitation_codes')
        .insert({
          code,
          role,
          created_by: user.id,
          expires_at: expiresAt,
        })
        .select()
        .single();

      if (error) throw error;
      return data as InvitationCode;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['invitation-codes'] });
      toast.success(`קוד הזמנה נוצר: ${data.code}`);
    },
    onError: (error) => {
      toast.error('שגיאה ביצירת קוד הזמנה');
      console.error('Create invitation code error:', error);
    },
  });
}

export function useDeactivateInvitationCode() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (codeId: string) => {
      const { error } = await supabase
        .from('invitation_codes')
        .update({ is_active: false })
        .eq('id', codeId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invitation-codes'] });
      toast.success('הקוד בוטל');
    },
    onError: (error) => {
      toast.error('שגיאה בביטול הקוד');
      console.error('Deactivate code error:', error);
    },
  });
}

// This function validates and uses an invitation code during registration
// It's called after the user is created
export async function validateAndUseInvitationCode(
  code: string,
  userId: string
): Promise<{ valid: boolean; role?: AppRole; error?: string }> {
  // First, fetch the code to validate it
  const { data: invitationCode, error: fetchError } = await supabase
    .from('invitation_codes')
    .select('*')
    .eq('code', code.toUpperCase())
    .eq('is_active', true)
    .is('used_by', null)
    .maybeSingle();

  if (fetchError) {
    console.error('Error fetching invitation code:', fetchError);
    return { valid: false, error: 'שגיאה בבדיקת הקוד' };
  }

  if (!invitationCode) {
    return { valid: false, error: 'קוד הזמנה לא תקין או כבר נוצל' };
  }

  // Check expiration
  if (invitationCode.expires_at && new Date(invitationCode.expires_at) < new Date()) {
    return { valid: false, error: 'קוד ההזמנה פג תוקף' };
  }

  // Mark the code as used
  const { error: updateError } = await supabase
    .from('invitation_codes')
    .update({
      used_by: userId,
      used_at: new Date().toISOString(),
      is_active: false,
    })
    .eq('id', invitationCode.id);

  if (updateError) {
    console.error('Error updating invitation code:', updateError);
    return { valid: false, error: 'שגיאה בשימוש בקוד' };
  }

  // Update the user's role
  const { error: profileError } = await supabase
    .from('profiles')
    .update({ role: invitationCode.role })
    .eq('user_id', userId);

  if (profileError) {
    console.error('Error updating profile role:', profileError);
    return { valid: false, error: 'שגיאה בעדכון התפקיד' };
  }

  // Update user_roles
  const { error: rolesError } = await supabase
    .from('user_roles')
    .update({ role: invitationCode.role })
    .eq('user_id', userId);

  if (rolesError) {
    console.error('Error updating user_roles:', rolesError);
    // Don't fail completely, profile was updated
  }

  return { valid: true, role: invitationCode.role as AppRole };
}
