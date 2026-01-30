export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      answer_files: {
        Row: {
          answer_id: string
          created_at: string
          file_name: string
          file_size: number | null
          file_type: string | null
          file_url: string
          id: string
        }
        Insert: {
          answer_id: string
          created_at?: string
          file_name: string
          file_size?: number | null
          file_type?: string | null
          file_url: string
          id?: string
        }
        Update: {
          answer_id?: string
          created_at?: string
          file_name?: string
          file_size?: number | null
          file_type?: string | null
          file_url?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "answer_files_answer_id_fkey"
            columns: ["answer_id"]
            isOneToOne: false
            referencedRelation: "answers"
            referencedColumns: ["id"]
          },
        ]
      }
      answers: {
        Row: {
          created_at: string
          feedback: string | null
          grade: number | null
          graded_at: string | null
          grader_id: string | null
          id: string
          question_id: string
          status: Database["public"]["Enums"]["answer_status"]
          student_id: string
          student_note: string | null
          submitted_at: string | null
          task_group_id: string | null
          task_id: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          feedback?: string | null
          grade?: number | null
          graded_at?: string | null
          grader_id?: string | null
          id?: string
          question_id: string
          status?: Database["public"]["Enums"]["answer_status"]
          student_id: string
          student_note?: string | null
          submitted_at?: string | null
          task_group_id?: string | null
          task_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          feedback?: string | null
          grade?: number | null
          graded_at?: string | null
          grader_id?: string | null
          id?: string
          question_id?: string
          status?: Database["public"]["Enums"]["answer_status"]
          student_id?: string
          student_note?: string | null
          submitted_at?: string | null
          task_group_id?: string | null
          task_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "answers_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "answers_task_group_id_fkey"
            columns: ["task_group_id"]
            isOneToOne: false
            referencedRelation: "task_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "answers_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_bans: {
        Row: {
          ban_reason: string | null
          banned_at: string
          banned_by: string | null
          banned_until: string | null
          class_id: string
          created_at: string
          group_number: number
          id: string
          is_auto_ban: boolean
          unbanned_at: string | null
          unbanned_by: string | null
          user_id: string
        }
        Insert: {
          ban_reason?: string | null
          banned_at?: string
          banned_by?: string | null
          banned_until?: string | null
          class_id: string
          created_at?: string
          group_number: number
          id?: string
          is_auto_ban?: boolean
          unbanned_at?: string | null
          unbanned_by?: string | null
          user_id: string
        }
        Update: {
          ban_reason?: string | null
          banned_at?: string
          banned_by?: string | null
          banned_until?: string | null
          class_id?: string
          created_at?: string
          group_number?: number
          id?: string
          is_auto_ban?: boolean
          unbanned_at?: string | null
          unbanned_by?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_bans_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      classes: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          name: string
          school_year: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          school_year?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          school_year?: string
          updated_at?: string
        }
        Relationships: []
      }
      group_chat_messages: {
        Row: {
          block_reason: string | null
          class_id: string
          created_at: string
          group_number: number
          id: string
          is_blocked: boolean
          message: string
          sender_id: string
          sender_name: string | null
        }
        Insert: {
          block_reason?: string | null
          class_id: string
          created_at?: string
          group_number: number
          id?: string
          is_blocked?: boolean
          message: string
          sender_id: string
          sender_name?: string | null
        }
        Update: {
          block_reason?: string | null
          class_id?: string
          created_at?: string
          group_number?: number
          id?: string
          is_blocked?: boolean
          message?: string
          sender_id?: string
          sender_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "group_chat_messages_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      group_topic_selections: {
        Row: {
          class_id: string
          created_at: string
          group_number: number
          id: string
          is_locked: boolean
          selected_by: string
          task_group_id: string
          topic_id: string
        }
        Insert: {
          class_id: string
          created_at?: string
          group_number: number
          id?: string
          is_locked?: boolean
          selected_by: string
          task_group_id: string
          topic_id: string
        }
        Update: {
          class_id?: string
          created_at?: string
          group_number?: number
          id?: string
          is_locked?: boolean
          selected_by?: string
          task_group_id?: string
          topic_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_topic_selections_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_topic_selections_task_group_id_fkey"
            columns: ["task_group_id"]
            isOneToOne: false
            referencedRelation: "task_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_topic_selections_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "topics"
            referencedColumns: ["id"]
          },
        ]
      }
      invitation_codes: {
        Row: {
          code: string
          created_at: string
          created_by: string
          expires_at: string | null
          id: string
          is_active: boolean
          role: Database["public"]["Enums"]["app_role"]
          used_at: string | null
          used_by: string | null
        }
        Insert: {
          code: string
          created_at?: string
          created_by: string
          expires_at?: string | null
          id?: string
          is_active?: boolean
          role: Database["public"]["Enums"]["app_role"]
          used_at?: string | null
          used_by?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          created_by?: string
          expires_at?: string | null
          id?: string
          is_active?: boolean
          role?: Database["public"]["Enums"]["app_role"]
          used_at?: string | null
          used_by?: string | null
        }
        Relationships: []
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          is_read: boolean
          message: string | null
          related_id: string | null
          title: string
          type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string | null
          related_id?: string | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string | null
          related_id?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          class_id: string | null
          created_at: string
          full_name: string | null
          group_number: number | null
          id: string
          is_active: boolean
          is_open_mode: boolean
          last_seen_at: string | null
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string
          user_id: string
        }
        Insert: {
          class_id?: string | null
          created_at?: string
          full_name?: string | null
          group_number?: number | null
          id?: string
          is_active?: boolean
          is_open_mode?: boolean
          last_seen_at?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          user_id: string
        }
        Update: {
          class_id?: string | null
          created_at?: string
          full_name?: string | null
          group_number?: number | null
          id?: string
          is_active?: boolean
          is_open_mode?: boolean
          last_seen_at?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      questions: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          order: number
          task_group_id: string | null
          task_id: string | null
          text: string
          title: string | null
          type: string
          updated_at: string
          video_url: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          order?: number
          task_group_id?: string | null
          task_id?: string | null
          text: string
          title?: string | null
          type?: string
          updated_at?: string
          video_url?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          order?: number
          task_group_id?: string | null
          task_id?: string | null
          text?: string
          title?: string | null
          type?: string
          updated_at?: string
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "questions_task_group_id_fkey"
            columns: ["task_group_id"]
            isOneToOne: false
            referencedRelation: "task_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "questions_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      submissions: {
        Row: {
          created_at: string
          id: string
          status: Database["public"]["Enums"]["submission_status"]
          student_id: string
          task_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          status?: Database["public"]["Enums"]["submission_status"]
          student_id: string
          task_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          status?: Database["public"]["Enums"]["submission_status"]
          student_id?: string
          task_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "submissions_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      task_groups: {
        Row: {
          created_at: string
          icon: string | null
          id: string
          name: string
          order: number
          topic_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          icon?: string | null
          id?: string
          name: string
          order?: number
          topic_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          icon?: string | null
          id?: string
          name?: string
          order?: number
          topic_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_groups_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "topics"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          created_at: string
          description: string | null
          id: string
          order: number
          task_group_id: string
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          order?: number
          task_group_id: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          order?: number
          task_group_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_task_group_id_fkey"
            columns: ["task_group_id"]
            isOneToOne: false
            referencedRelation: "task_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      teacher_classes: {
        Row: {
          class_id: string
          created_at: string
          id: string
          teacher_id: string
        }
        Insert: {
          class_id: string
          created_at?: string
          id?: string
          teacher_id: string
        }
        Update: {
          class_id?: string
          created_at?: string
          id?: string
          teacher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "teacher_classes_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      teacher_permissions: {
        Row: {
          can_manage_questions: boolean
          created_at: string
          id: string
          teacher_id: string
          updated_at: string
        }
        Insert: {
          can_manage_questions?: boolean
          created_at?: string
          id?: string
          teacher_id: string
          updated_at?: string
        }
        Update: {
          can_manage_questions?: boolean
          created_at?: string
          id?: string
          teacher_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      teacher_topic_permissions: {
        Row: {
          created_at: string
          id: string
          teacher_id: string
          topic_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          teacher_id: string
          topic_id: string
        }
        Update: {
          created_at?: string
          id?: string
          teacher_id?: string
          topic_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "teacher_topic_permissions_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "topics"
            referencedColumns: ["id"]
          },
        ]
      }
      topics: {
        Row: {
          coming_soon_text: string | null
          created_at: string
          icon: string
          id: string
          is_enabled: boolean
          name: string
          order: number
          updated_at: string
        }
        Insert: {
          coming_soon_text?: string | null
          created_at?: string
          icon?: string
          id?: string
          is_enabled?: boolean
          name: string
          order?: number
          updated_at?: string
        }
        Update: {
          coming_soon_text?: string | null
          created_at?: string
          icon?: string
          id?: string
          is_enabled?: boolean
          name?: string
          order?: number
          updated_at?: string
        }
        Relationships: []
      }
      user_credentials: {
        Row: {
          created_at: string | null
          id: string
          initial_password: string | null
          user_id: string
          username: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          initial_password?: string | null
          user_id: string
          username: string
        }
        Update: {
          created_at?: string | null
          id?: string
          initial_password?: string | null
          user_id?: string
          username?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_group_member_ids: { Args: { _user_id: string }; Returns: string[] }
      get_my_class_id: { Args: never; Returns: string }
      get_my_group_number: { Args: never; Returns: number }
      get_user_role: {
        Args: { _user_id: string }
        Returns: Database["public"]["Enums"]["app_role"]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_user_active: { Args: { _user_id: string }; Returns: boolean }
    }
    Enums: {
      answer_status:
        | "draft"
        | "submitted"
        | "waiting_review"
        | "returned"
        | "approved"
      app_role: "admin" | "teacher" | "student"
      submission_status:
        | "not_submitted"
        | "pending_review"
        | "returned"
        | "approved"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      answer_status: [
        "draft",
        "submitted",
        "waiting_review",
        "returned",
        "approved",
      ],
      app_role: ["admin", "teacher", "student"],
      submission_status: [
        "not_submitted",
        "pending_review",
        "returned",
        "approved",
      ],
    },
  },
} as const
