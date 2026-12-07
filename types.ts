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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      ai_generation_control: {
        Row: {
          id: number
          paused: boolean
          reason: string | null
        }
        ComputedFields: never
        Insert: {
          id?: number
          paused?: boolean
          reason?: string | null
        }
        Update: {
          id?: number
          paused?: boolean
          reason?: string | null
        }
        Relationships: []
      }
      contact_messages: {
        Row: {
          created_at: string
          email: string
          id: string
          message: string
          name: string
          read: boolean
          topic: string | null
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          message: string
          name: string
          read?: boolean
          topic?: string | null
          whatsapp?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          message?: string
          name?: string
          read?: boolean
          topic?: string | null
          whatsapp?: string | null
        }
        Relationships: []
      }
      order_drafts: {
        Row: {
          created_at: string
          file_name: string
          file_path: string
          id: string
          note: string | null
          order_id: string
          prompt: string | null
          version: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          file_name: string
          file_path: string
          id?: string
          note?: string | null
          order_id: string
          prompt?: string | null
          version?: number
        }
        Update: {
          created_at?: string
          file_name?: string
          file_path?: string
          id?: string
          note?: string | null
          order_id?: string
          prompt?: string | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_drafts_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          access_token: string
          admin_note: string | null
          agent_help: boolean
          brief: Json | null
          client_approved_at: string | null
          client_change_request: string | null
          created_at: string
          customer_email: string
          customer_name: string
          customer_whatsapp: string
          downloaded_at: string | null
          draft_bundle_name: string | null
          draft_bundle_path: string | null
          draft_file_name: string | null
          draft_file_path: string | null
          draft_prompt: string | null
          email_key: string | null
          final_file_name: string | null
          final_file_path: string | null
          followup_sent_at: string | null
          generation_count: number
          generation_error: string | null
          generation_lease_until: string | null
          generation_state: string
          google_review_clicked: boolean
          google_review_clicked_at: string | null
          google_review_done: boolean
          id: string
          is_free: boolean
          order_status: string
          payment_status: string
          price_pkr: number
          private_feedback: string | null
          product_name: string
          product_slug: string
          reference_file_path: string | null
          revision_count: number
          stripe_session_id: string | null
          total_pkr: number
          whatsapp_key: string | null
        }
        ComputedFields: never
        Insert: {
          access_token?: string
          admin_note?: string | null
          agent_help?: boolean
          brief?: Json | null
          client_approved_at?: string | null
          client_change_request?: string | null
          created_at?: string
          customer_email: string
          customer_name: string
          customer_whatsapp: string
          downloaded_at?: string | null
          draft_bundle_name?: string | null
          draft_bundle_path?: string | null
          draft_file_name?: string | null
          draft_file_path?: string | null
          draft_prompt?: string | null
          email_key?: never
          final_file_name?: string | null
          final_file_path?: string | null
          followup_sent_at?: string | null
          generation_count?: number
          generation_error?: string | null
          generation_lease_until?: string | null
          generation_state?: string
          google_review_clicked?: boolean
          google_review_clicked_at?: string | null
          google_review_done?: boolean
          id?: string
          is_free?: boolean
          order_status?: string
          payment_status?: string
          price_pkr: number
          private_feedback?: string | null
          product_name: string
          product_slug: string
          reference_file_path?: string | null
          revision_count?: number
          stripe_session_id?: string | null
          total_pkr: number
          whatsapp_key?: never
        }
        Update: {
          access_token?: string
          admin_note?: string | null
          agent_help?: boolean
          brief?: Json | null
          client_approved_at?: string | null
          client_change_request?: string | null
          created_at?: string
          customer_email?: string
          customer_name?: string
          customer_whatsapp?: string
          downloaded_at?: string | null
          draft_bundle_name?: string | null
          draft_bundle_path?: string | null
          draft_file_name?: string | null
          draft_file_path?: string | null
          draft_prompt?: string | null
          email_key?: never
          final_file_name?: string | null
          final_file_path?: string | null
          followup_sent_at?: string | null
          generation_count?: number
          generation_error?: string | null
          generation_lease_until?: string | null
          generation_state?: string
          google_review_clicked?: boolean
          google_review_clicked_at?: string | null
          google_review_done?: boolean
          id?: string
          is_free?: boolean
          order_status?: string
          payment_status?: string
          price_pkr?: number
          private_feedback?: string | null
          product_name?: string
          product_slug?: string
          reference_file_path?: string | null
          revision_count?: number
          stripe_session_id?: string | null
          total_pkr?: number
          whatsapp_key?: never
        }
        Relationships: []
      }
      reviews: {
        Row: {
          approved: boolean
          comment: string
          created_at: string
          id: string
          name: string
          order_id: string
          product_name: string
          product_slug: string
          rating: number
        }
        ComputedFields: never
        Insert: {
          approved?: boolean
          comment: string
          created_at?: string
          id?: string
          name: string
          order_id: string
          product_name: string
          product_slug: string
          rating: number
        }
        Update: {
          approved?: boolean
          comment?: string
          created_at?: string
          id?: string
          name?: string
          order_id?: string
          product_name?: string
          product_slug?: string
          rating?: number
        }
        Relationships: [
          {
            foreignKeyName: "reviews_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      service_prices: {
        Row: {
          normal_price_pkr: number
          product_slug: string
        }
        ComputedFields: never
        Insert: {
          normal_price_pkr: number
          product_slug: string
        }
        Update: {
          normal_price_pkr?: number
          product_slug?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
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
      claim_order_generation: { Args: { _order_id: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "user"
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
      app_role: ["admin", "user"],
    },
  },
} as const
