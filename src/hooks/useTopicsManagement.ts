import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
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
      toast.success('התחום נוצר בהצלחה', { description: 'התחום נוסף לרשימה' });
    },
    onError: (error) => {
      toast.error('שגיאה ביצירת התחום', { description: 'בדוק את הפרטים ונסה שוב' });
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
      toast.success('התחום עודכן בהצלחה', { description: 'השינויים נשמרו' });
    },
    onError: (error) => {
      toast.error('שגיאה בעדכון התחום', { description: 'נסה שוב' });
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
      toast.error('שגיאה במחיקת התחום', { description: 'ייתכן שיש תוכן משויך' });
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
      toast.success('נושא STEM נוצר בהצלחה', { description: 'הנושא נוסף לתחום' });
    },
    onError: (error) => {
      toast.error('שגיאה ביצירת נושא STEM', { description: 'בדוק את הפרטים ונסה שוב' });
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
      toast.success('נושא STEM עודכן בהצלחה', { description: 'השינויים נשמרו' });
    },
    onError: (error) => {
      toast.error('שגיאה בעדכון נושא STEM', { description: 'נסה שוב' });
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
      toast.error('שגיאה במחיקת נושא STEM', { description: 'ייתכן שיש משימות משויכות' });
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
      toast.success('המשימה נוצרה בהצלחה', { description: 'המשימה נוספה לנושא' });
    },
    onError: (error) => {
      toast.error('שגיאה ביצירת המשימה', { description: 'בדוק את הפרטים ונסה שוב' });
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
      toast.success('המשימה עודכנה בהצלחה', { description: 'השינויים נשמרו' });
    },
    onError: (error) => {
      toast.error('שגיאה בעדכון המשימה', { description: 'נסה שוב' });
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
      toast.error('שגיאה במחיקת המשימה', { description: 'ייתכן שיש שאלות משויכות' });
      console.error('Delete task error:', error);
    },
  });
}

// ============ Questions/Content Items ============

export interface Question {
  id: string;
  task_id: string | null;
  task_group_id: string | null;
  order: number;
  is_active: boolean;
  text: string;
  title: string | null;
  type: 'question' | 'video';
  video_url: string | null;
  created_at: string;
  updated_at: string;
}

// Questions by task group (new flow - directly under task group)
export function useQuestionsByTaskGroup(taskGroupId?: string) {
  const { profile } = useAuth();

  return useQuery({
    queryKey: ['admin-questions-by-group', taskGroupId],
    queryFn: async () => {
      if (!taskGroupId) return [];
      
      const { data, error } = await supabase
        .from('questions')
        .select('*')
        .eq('task_group_id', taskGroupId)
        .order('order', { ascending: true });

      if (error) throw error;
      return data as Question[];
    },
    enabled: !!profile && !!taskGroupId && (profile.role === 'admin' || profile.role === 'teacher'),
  });
}

// Legacy: Questions by task (kept for backward compatibility)
export function useQuestions(taskId?: string) {
  const { profile } = useAuth();

  return useQuery({
    queryKey: ['admin-questions', taskId],
    queryFn: async () => {
      if (!taskId) return [];
      
      const { data, error } = await supabase
        .from('questions')
        .select('*')
        .eq('task_id', taskId)
        .order('order', { ascending: true });

      if (error) throw error;
      return data as Question[];
    },
    enabled: !!profile && !!taskId && (profile.role === 'admin' || profile.role === 'teacher'),
  });
}

export function useCreateQuestion() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ 
      task_group_id, 
      type, 
      title, 
      text, 
      video_url 
    }: { 
      task_group_id: string; 
      type: 'question' | 'video';
      title?: string;
      text?: string;
      video_url?: string;
    }) => {
      const { data: existing } = await supabase
        .from('questions')
        .select('order')
        .eq('task_group_id', task_group_id)
        .order('order', { ascending: false })
        .limit(1);

      const maxOrder = existing?.[0]?.order ?? -1;

      const { data, error } = await supabase
        .from('questions')
        .insert({
          task_group_id,
          type,
          title: title || null,
          text: text || '',
          video_url: video_url || null,
          order: maxOrder + 1,
          is_active: true,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-questions-by-group'] });
      toast.success('הפריט נוסף בהצלחה', { description: 'הפריט נוסף לנושא' });
    },
    onError: (error) => {
      toast.error('שגיאה בהוספת הפריט', { description: 'בדוק את הפרטים ונסה שוב' });
      console.error('Create question error:', error);
    },
  });
}

export function useUpdateQuestion() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      title,
      text,
      video_url,
      is_active,
      type,
    }: {
      id: string;
      title?: string;
      text?: string;
      video_url?: string;
      is_active?: boolean;
      type?: 'question' | 'video';
    }) => {
      const updates: Record<string, unknown> = {};
      if (title !== undefined) updates.title = title;
      if (text !== undefined) updates.text = text;
      if (video_url !== undefined) updates.video_url = video_url;
      if (is_active !== undefined) updates.is_active = is_active;
      if (type !== undefined) updates.type = type;

      const { error } = await supabase
        .from('questions')
        .update(updates)
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-questions'] });
      queryClient.invalidateQueries({ queryKey: ['admin-questions-by-group'] });
      toast.success('הפריט עודכן בהצלחה');
    },
    onError: (error) => {
      toast.error('שגיאה בעדכון הפריט');
      console.error('Update question error:', error);
    },
  });
}

export function useDeleteQuestion() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('questions')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-questions'] });
      queryClient.invalidateQueries({ queryKey: ['admin-questions-by-group'] });
      toast.success('הפריט נמחק בהצלחה');
    },
    onError: (error) => {
      toast.error('שגיאה במחיקת הפריט');
      console.error('Delete question error:', error);
    },
  });
}

export function useReorderQuestion() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ 
      id, 
      newOrder,
      swapWithId,
      swapWithOrder,
    }: { 
      id: string; 
      newOrder: number;
      swapWithId: string;
      swapWithOrder: number;
    }) => {
      // Update the first item
      const { error: error1 } = await supabase
        .from('questions')
        .update({ order: newOrder })
        .eq('id', id);

      if (error1) throw error1;

      // Update the second item
      const { error: error2 } = await supabase
        .from('questions')
        .update({ order: swapWithOrder })
        .eq('id', swapWithId);

      if (error2) throw error2;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-questions'] });
      queryClient.invalidateQueries({ queryKey: ['admin-questions-by-group'] });
    },
    onError: (error) => {
      toast.error('שגיאה בשינוי הסדר');
      console.error('Reorder question error:', error);
    },
  });
}
