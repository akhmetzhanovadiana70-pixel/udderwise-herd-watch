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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      animals: {
        Row: {
          arrival_date: string | null
          birth_date: string | null
          breed: string | null
          father: string | null
          group_name: string | null
          id: number
          inz: string | null
          mother_id: number | null
          name: string | null
          note: string | null
          origin: string | null
          origin_country_no: string | null
          sex: string | null
          status: string | null
          updated_at: string
          updated_by: string | null
          weight_date: string | null
          weight_kg: number | null
        }
        Insert: {
          arrival_date?: string | null
          birth_date?: string | null
          breed?: string | null
          father?: string | null
          group_name?: string | null
          id: number
          inz?: string | null
          mother_id?: number | null
          name?: string | null
          note?: string | null
          origin?: string | null
          origin_country_no?: string | null
          sex?: string | null
          status?: string | null
          updated_at?: string
          updated_by?: string | null
          weight_date?: string | null
          weight_kg?: number | null
        }
        Update: {
          arrival_date?: string | null
          birth_date?: string | null
          breed?: string | null
          father?: string | null
          group_name?: string | null
          id?: number
          inz?: string | null
          mother_id?: number | null
          name?: string | null
          note?: string | null
          origin?: string | null
          origin_country_no?: string | null
          sex?: string | null
          status?: string | null
          updated_at?: string
          updated_by?: string | null
          weight_date?: string | null
          weight_kg?: number | null
        }
        Relationships: []
      }
      calvings: {
        Row: {
          animal_id: number
          calf_id: number | null
          calf_sex: string | null
          calf_weight: number | null
          calving_date: string | null
          created_at: string
          created_by: string | null
          ease: string | null
          id: number
          lactation_no: number | null
          note: string | null
          source: string
        }
        Insert: {
          animal_id: number
          calf_id?: number | null
          calf_sex?: string | null
          calf_weight?: number | null
          calving_date?: string | null
          created_at?: string
          created_by?: string | null
          ease?: string | null
          id?: number
          lactation_no?: number | null
          note?: string | null
          source?: string
        }
        Update: {
          animal_id?: number
          calf_id?: number | null
          calf_sex?: string | null
          calf_weight?: number | null
          calving_date?: string | null
          created_at?: string
          created_by?: string | null
          ease?: string | null
          id?: number
          lactation_no?: number | null
          note?: string | null
          source?: string
        }
        Relationships: []
      }
      disposals: {
        Row: {
          act_no: string | null
          animal_id: number
          created_at: string
          created_by: string | null
          disp_date: string | null
          id: number
          kind: string | null
          live_weight: number | null
          reason: string | null
          source: string
        }
        Insert: {
          act_no?: string | null
          animal_id: number
          created_at?: string
          created_by?: string | null
          disp_date?: string | null
          id?: number
          kind?: string | null
          live_weight?: number | null
          reason?: string | null
          source?: string
        }
        Update: {
          act_no?: string | null
          animal_id?: number
          created_at?: string
          created_by?: string | null
          disp_date?: string | null
          id?: number
          kind?: string | null
          live_weight?: number | null
          reason?: string | null
          source?: string
        }
        Relationships: []
      }
      inseminations: {
        Row: {
          animal_id: number
          bull: string | null
          created_at: string
          created_by: string | null
          id: number
          ins_date: string | null
          method: string | null
          source: string
          technician: string | null
          us_date: string | null
          us_result: string | null
        }
        Insert: {
          animal_id: number
          bull?: string | null
          created_at?: string
          created_by?: string | null
          id?: number
          ins_date?: string | null
          method?: string | null
          source?: string
          technician?: string | null
          us_date?: string | null
          us_result?: string | null
        }
        Update: {
          animal_id?: number
          bull?: string | null
          created_at?: string
          created_by?: string | null
          id?: number
          ins_date?: string | null
          method?: string | null
          source?: string
          technician?: string | null
          us_date?: string | null
          us_result?: string | null
        }
        Relationships: []
      }
      milk_tests: {
        Row: {
          animal_id: number
          created_at: string
          created_by: string | null
          dim: number | null
          fat: number | null
          id: number
          milk_kg: number | null
          protein: number | null
          scc: number | null
          source: string
          test_date: string
        }
        Insert: {
          animal_id: number
          created_at?: string
          created_by?: string | null
          dim?: number | null
          fat?: number | null
          id?: number
          milk_kg?: number | null
          protein?: number | null
          scc?: number | null
          source?: string
          test_date: string
        }
        Update: {
          animal_id?: number
          created_at?: string
          created_by?: string | null
          dim?: number | null
          fat?: number | null
          id?: number
          milk_kg?: number | null
          protein?: number | null
          scc?: number | null
          source?: string
          test_date?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          full_name: string | null
          id: string
        }
        Insert: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
        }
        Update: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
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
      vet_treatments: {
        Row: {
          animal_id: number
          course_days: number | null
          created_at: string
          created_by: string | null
          diagnosis: string | null
          dose: string | null
          drug: string | null
          id: number
          milk_withdrawal_days: number | null
          route: string | null
          source: string
          treat_date: string | null
          vet: string | null
        }
        Insert: {
          animal_id: number
          course_days?: number | null
          created_at?: string
          created_by?: string | null
          diagnosis?: string | null
          dose?: string | null
          drug?: string | null
          id?: number
          milk_withdrawal_days?: number | null
          route?: string | null
          source?: string
          treat_date?: string | null
          vet?: string | null
        }
        Update: {
          animal_id?: number
          course_days?: number | null
          created_at?: string
          created_by?: string | null
          diagnosis?: string | null
          dose?: string | null
          drug?: string | null
          id?: number
          milk_withdrawal_days?: number | null
          route?: string | null
          source?: string
          treat_date?: string | null
          vet?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_any_role: {
        Args: {
          _roles: Database["public"]["Enums"]["app_role"][]
          _user_id: string
        }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      herd_monthly: {
        Args: never
        Returns: {
          calvings: number
          fat: number
          inseminations: number
          milk: number
          month: string
          protein: number
          scc: number
          tests: number
          treatments: number
        }[]
      }
      is_staff: { Args: { _user_id: string }; Returns: boolean }
    }
    Enums: {
      app_role:
        | "manager"
        | "zootechnician"
        | "veterinarian"
        | "insemination_tech"
        | "maternity_operator"
        | "lab_specialist"
        | "milk_operator"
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
      app_role: [
        "manager",
        "zootechnician",
        "veterinarian",
        "insemination_tech",
        "maternity_operator",
        "lab_specialist",
        "milk_operator",
      ],
    },
  },
} as const
