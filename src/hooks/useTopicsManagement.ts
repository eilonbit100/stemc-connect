import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { toast } from 'sonner';

// ============ Topics ============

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
      toast.success('התחום נוצר בהצלחה');
    },
    onError: (error) => {
      toast.error('שגיאה ביצירת התחום');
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
      toast.success('התחום עודכן בהצלחה');
    },
    onError: (error) => {
      toast.error('שגיאה בעדכון התחום');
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
      toast.success('התחום נמחק בהצלחה');
    },
    onError: (error) => {
      toast.error('שגיאה במחיקת התחום');
      console.error('Delete topic error:', error);
    },
  });
}

// ============ Task Groups ============

export function useTaskGroups(topicId?: string) {
  const { profile } = useAuth();

  return useQuery({
    queryKey: ['admin-task-groups', topicId],
    queryFn: async () => {
      if (!topicId) return [];
      
      const { data, error } = await supabase
        .from('task_groups')
        .select('*')
        .eq('topic_id', topicId)
        .order('order', { ascending: true });

      if (error) throw error;
      return data;
    },
    enabled: !!profile && !!topicId && (profile.role === 'admin' || profile.role === 'teacher'),
  });
}

export function useCreateTaskGroup() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ name, icon, topic_id }: { name: string; icon: string; topic_id: string }) => {
      const { data: existing } = await supabase
        .from('task_groups')
        .select('order')
        .eq('topic_id', topic_id)
        .order('order', { ascending: false })
        .limit(1);

      const maxOrder = existing?.[0]?.order ?? -1;

      const { data, error } = await supabase
        .from('task_groups')
        .insert({
          name,
          icon,
          topic_id,
          order: maxOrder + 1,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-task-groups'] });
      toast.success('נושא STEM נוצר בהצלחה');
    },
    onError: (error) => {
      toast.error('שגיאה ביצירת נושא STEM');
      console.error('Create task group error:', error);
    },
  });
}

export function useUpdateTaskGroup() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      name,
      icon,
    }: {
      id: string;
      name?: string;
      icon?: string;
    }) => {
      const updates: Record<string, unknown> = {};
      if (name !== undefined) updates.name = name;
      if (icon !== undefined) updates.icon = icon;

      const { error } = await supabase
        .from('task_groups')
        .update(updates)
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-task-groups'] });
      toast.success('נושא STEM עודכן בהצלחה');
    },
    onError: (error) => {
      toast.error('שגיאה בעדכון נושא STEM');
      console.error('Update task group error:', error);
    },
  });
}

export function useDeleteTaskGroup() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('task_groups')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-task-groups'] });
      toast.success('נושא STEM נמחק בהצלחה');
    },
    onError: (error) => {
      toast.error('שגיאה במחיקת נושא STEM');
      console.error('Delete task group error:', error);
    },
  });
}

// ============ Tasks ============

export function useTasks(taskGroupId?: string) {
  const { profile } = useAuth();

  return useQuery({
    queryKey: ['admin-tasks', taskGroupId],
    queryFn: async () => {
      if (!taskGroupId) return [];
      
      const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .eq('task_group_id', taskGroupId)
        .order('order', { ascending: true });

      if (error) throw error;
      return data;
    },
    enabled: !!profile && !!taskGroupId && (profile.role === 'admin' || profile.role === 'teacher'),
  });
}

export function useCreateTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ title, description, task_group_id }: { title: string; description?: string; task_group_id: string }) => {
      const { data: existing } = await supabase
        .from('tasks')
        .select('order')
        .eq('task_group_id', task_group_id)
        .order('order', { ascending: false })
        .limit(1);

      const maxOrder = existing?.[0]?.order ?? -1;

      const { data, error } = await supabase
        .from('tasks')
        .insert({
          title,
          description: description || null,
          task_group_id,
          order: maxOrder + 1,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-tasks'] });
      toast.success('המשימה נוצרה בהצלחה');
    },
    onError: (error) => {
      toast.error('שגיאה ביצירת המשימה');
      console.error('Create task error:', error);
    },
  });
}

export function useUpdateTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      title,
      description,
    }: {
      id: string;
      title?: string;
      description?: string;
    }) => {
      const updates: Record<string, unknown> = {};
      if (title !== undefined) updates.title = title;
      if (description !== undefined) updates.description = description;

      const { error } = await supabase
        .from('tasks')
        .update(updates)
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-tasks'] });
      toast.success('המשימה עודכנה בהצלחה');
    },
    onError: (error) => {
      toast.error('שגיאה בעדכון המשימה');
      console.error('Update task error:', error);
    },
  });
}

export function useDeleteTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('tasks')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-tasks'] });
      toast.success('המשימה נמחקה בהצלחה');
    },
    onError: (error) => {
      toast.error('שגיאה במחיקת המשימה');
      console.error('Delete task error:', error);
    },
  });
}
