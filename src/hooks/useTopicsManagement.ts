import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { toast } from 'sonner';

export function useTopics() {
  const { profile } = useAuth();

  return useQuery({
    queryKey: ['admin-topics'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('topics')
        .select('*')
        .order('order', { ascending: true });

      if (error) throw error;
      return data;
    },
    enabled: !!profile && (profile.role === 'admin' || profile.role === 'teacher'),
  });
}

export function useCreateTopic() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ name, icon }: { name: string; icon: string }) => {
      // Get the max order
      const { data: existingTopics } = await supabase
        .from('topics')
        .select('order')
        .order('order', { ascending: false })
        .limit(1);

      const maxOrder = existingTopics?.[0]?.order ?? -1;

      const { data, error } = await supabase
        .from('topics')
        .insert({
          name,
          icon,
          order: maxOrder + 1,
          is_enabled: false,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-topics'] });
      queryClient.invalidateQueries({ queryKey: ['topics'] });
      toast.success('הנושא נוצר בהצלחה');
    },
    onError: (error) => {
      toast.error('שגיאה ביצירת הנושא');
      console.error('Create topic error:', error);
    },
  });
}

export function useUpdateTopic() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      name,
      icon,
      is_enabled,
      coming_soon_text,
    }: {
      id: string;
      name?: string;
      icon?: string;
      is_enabled?: boolean;
      coming_soon_text?: string;
    }) => {
      const updates: Record<string, unknown> = {};
      if (name !== undefined) updates.name = name;
      if (icon !== undefined) updates.icon = icon;
      if (is_enabled !== undefined) updates.is_enabled = is_enabled;
      if (coming_soon_text !== undefined) updates.coming_soon_text = coming_soon_text;

      const { error } = await supabase
        .from('topics')
        .update(updates)
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-topics'] });
      queryClient.invalidateQueries({ queryKey: ['topics'] });
      toast.success('הנושא עודכן בהצלחה');
    },
    onError: (error) => {
      toast.error('שגיאה בעדכון הנושא');
      console.error('Update topic error:', error);
    },
  });
}

export function useDeleteTopic() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('topics')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-topics'] });
      queryClient.invalidateQueries({ queryKey: ['topics'] });
      toast.success('הנושא נמחק בהצלחה');
    },
    onError: (error) => {
      toast.error('שגיאה במחיקת הנושא');
      console.error('Delete topic error:', error);
    },
  });
}
