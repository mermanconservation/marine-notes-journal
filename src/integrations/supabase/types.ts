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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      article_citation_counts: {
        Row: {
          article_id: string
          checked_at: string
          citation_count: number
          doi: string
          source: string
        }
        ComputedFields: never
        Insert: {
          article_id: string
          checked_at?: string
          citation_count: number
          doi: string
          source: string
        }
        Update: {
          article_id?: string
          checked_at?: string
          citation_count?: number
          doi?: string
          source?: string
        }
        Relationships: []
      }
      article_usage_events: {
        Row: {
          article_id: string
          created_at: string
          event_type: string
          id: number
          visitor_hash: string
        }
        ComputedFields: never
        Insert: {
          article_id: string
          created_at?: string
          event_type: string
          id?: never
          visitor_hash: string
        }
        Update: {
          article_id?: string
          created_at?: string
          event_type?: string
          id?: never
          visitor_hash?: string
        }
        Relationships: []
      }
      articles: {
        Row: {
          abstract: string
          authors: string
          created_at: string
          doi: string
          external_doi: string | null
          id: number
          issue: string
          orcid_ids: string[] | null
          pages: string | null
          pdf_url: string | null
          publication_date: string
          resolver_url: string
          supplementary_files: NonNullable<Json>
          title: string
          type: string
          volume: string
        }
        ComputedFields: never
        Insert: {
          abstract: string
          authors: string
          created_at?: string
          doi: string
          external_doi?: string | null
          id?: number
          issue: string
          orcid_ids?: string[] | null
          pages?: string | null
          pdf_url?: string | null
          publication_date?: string
          resolver_url: string
          supplementary_files?: NonNullable<Json>
          title: string
          type: string
          volume: string
        }
        Update: {
          abstract?: string
          authors?: string
          created_at?: string
          doi?: string
          external_doi?: string | null
          id?: number
          issue?: string
          orcid_ids?: string[] | null
          pages?: string | null
          pdf_url?: string | null
          publication_date?: string
          resolver_url?: string
          supplementary_files?: NonNullable<Json>
          title?: string
          type?: string
          volume?: string
        }
        Relationships: []
      }
      editor_notifications: {
        Row: {
          author_email: string
          author_name: string
          created_at: string
          id: string
          is_read: boolean
          manuscript_type: string
          message: string
          submission_id: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          author_email: string
          author_name: string
          created_at?: string
          id?: string
          is_read?: boolean
          manuscript_type: string
          message?: string
          submission_id?: string | null
          title: string
        }
        Update: {
          author_email?: string
          author_name?: string
          created_at?: string
          id?: string
          is_read?: boolean
          manuscript_type?: string
          message?: string
          submission_id?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "editor_notifications_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "manuscript_submissions"
            referencedColumns: ["id"]
          },
        ]
      }
      journal_indexes: {
        Row: {
          created_at: string
          description: string
          id: string
          logo_url: string
          metric_checked_on: string | null
          metric_label: string
          metric_source_url: string
          metric_value: number | null
          name: string
          profile_url: string
          slug: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          id?: string
          logo_url?: string
          metric_checked_on?: string | null
          metric_label?: string
          metric_source_url?: string
          metric_value?: number | null
          name: string
          profile_url: string
          slug: string
          status: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          logo_url?: string
          metric_checked_on?: string | null
          metric_label?: string
          metric_source_url?: string
          metric_value?: number | null
          name?: string
          profile_url?: string
          slug?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      journal_issues: {
        Row: {
          cover_url: string | null
          created_at: string
          id: string
          issue: string
          issue_pdf_url: string | null
          notes: string | null
          status: string
          updated_at: string
          volume: string
          year: number
        }
        ComputedFields: never
        Insert: {
          cover_url?: string | null
          created_at?: string
          id?: string
          issue: string
          issue_pdf_url?: string | null
          notes?: string | null
          status?: string
          updated_at?: string
          volume: string
          year: number
        }
        Update: {
          cover_url?: string | null
          created_at?: string
          id?: string
          issue?: string
          issue_pdf_url?: string | null
          notes?: string | null
          status?: string
          updated_at?: string
          volume?: string
          year?: number
        }
        Relationships: []
      }
      manuscript_submissions: {
        Row: {
          abstract: string
          all_authors: string
          assigned_reviewer_id: string | null
          copyright_agreed: boolean
          corresponding_author_affiliation: string
          corresponding_author_email: string
          corresponding_author_name: string
          corresponding_author_orcid: string | null
          cover_letter: string | null
          created_at: string
          decision_date: string | null
          file_paths: string[] | null
          id: string
          keywords: string
          manuscript_type: string
          pipeline_results: Json | null
          pipeline_status: string
          status: string
          submitted_by_editor: boolean
          submitted_by_editor_email: string | null
          submitted_by_editor_name: string | null
          submitted_by_user_id: string | null
          supplementary_paths: string[]
          title: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          abstract: string
          all_authors: string
          assigned_reviewer_id?: string | null
          copyright_agreed?: boolean
          corresponding_author_affiliation: string
          corresponding_author_email: string
          corresponding_author_name: string
          corresponding_author_orcid?: string | null
          cover_letter?: string | null
          created_at?: string
          decision_date?: string | null
          file_paths?: string[] | null
          id?: string
          keywords: string
          manuscript_type: string
          pipeline_results?: Json | null
          pipeline_status?: string
          status?: string
          submitted_by_editor?: boolean
          submitted_by_editor_email?: string | null
          submitted_by_editor_name?: string | null
          submitted_by_user_id?: string | null
          supplementary_paths?: string[]
          title: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          abstract?: string
          all_authors?: string
          assigned_reviewer_id?: string | null
          copyright_agreed?: boolean
          corresponding_author_affiliation?: string
          corresponding_author_email?: string
          corresponding_author_name?: string
          corresponding_author_orcid?: string | null
          cover_letter?: string | null
          created_at?: string
          decision_date?: string | null
          file_paths?: string[] | null
          id?: string
          keywords?: string
          manuscript_type?: string
          pipeline_results?: Json | null
          pipeline_status?: string
          status?: string
          submitted_by_editor?: boolean
          submitted_by_editor_email?: string | null
          submitted_by_editor_name?: string | null
          submitted_by_user_id?: string | null
          supplementary_paths?: string[]
          title?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      metrics_integrations: {
        Row: {
          config: NonNullable<Json>
          enabled: boolean
          key: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          config?: NonNullable<Json>
          enabled?: boolean
          key: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          config?: NonNullable<Json>
          enabled?: boolean
          key?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      submission_reviews: {
        Row: {
          action: string
          comment: string | null
          created_at: string
          id: string
          reviewer_id: string
          submission_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          comment?: string | null
          created_at?: string
          id?: string
          reviewer_id: string
          submission_id: string
        }
        Update: {
          action?: string
          comment?: string | null
          created_at?: string
          id?: string
          reviewer_id?: string
          submission_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "submission_reviews_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "manuscript_submissions"
            referencedColumns: ["id"]
          },
        ]
      }
      unlock_requests: {
        Row: {
          created_at: string
          decided_at: string | null
          decided_by: string | null
          decision_comment: string | null
          id: string
          reason: string
          requested_by: string
          status: string
          submission_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_comment?: string | null
          id?: string
          reason: string
          requested_by: string
          status?: string
          submission_id: string
        }
        Update: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_comment?: string | null
          id?: string
          reason?: string
          requested_by?: string
          status?: string
          submission_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "unlock_requests_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "manuscript_submissions"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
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
      add_supplementary_paths: {
        Args: { _paths: string[]; _submission_id: string }
        Returns: undefined
      }
      article_usage_totals: {
        Args: Record<PropertyKey, never>
        Returns: {
          article_id: string
          event_type: string
          first_recorded: string
          total: number
        }[]
      }
      claim_submissions_by_email: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      mark_submission_already_published: {
        Args: { _submission_id: string }
        Returns: undefined
      }
      record_article_usage: {
        Args: {
          _article_id: string
          _event_type: string
          _visitor_hash: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "editor" | "user"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
      app_role: ["admin", "editor", "user"],
    },
  },
} as const
