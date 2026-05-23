// =============================================================================
// Supabase Database Types
// =============================================================================
// Este archivo se autogenera. Para regenerar después de cambios al schema:
//   npx supabase gen types typescript --local > src/lib/supabase/types.ts
//
// Por ahora, escritos a mano hasta que se conecte el proyecto Supabase real.
// =============================================================================

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      businesses: {
        Row: {
          id: string;
          owner_id: string;
          name: string;
          slug: string;
          whatsapp_phone: string | null;
          kapso_account_id: string | null;
          country: string;
          bot_active: boolean;
          custom_instructions: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          owner_id: string;
          name: string;
          slug: string;
          whatsapp_phone?: string | null;
          kapso_account_id?: string | null;
          country?: string;
          bot_active?: boolean;
          custom_instructions?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['businesses']['Insert']>;
      };
      services: {
        Row: {
          id: string;
          business_id: string;
          name: string;
          price: number;
          duration_minutes: number;
          description: string | null;
          active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          business_id: string;
          name: string;
          price: number;
          duration_minutes?: number;
          description?: string | null;
          active?: boolean;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['services']['Insert']>;
      };
      business_hours: {
        Row: {
          id: string;
          business_id: string;
          day_of_week: number;
          open_time: string | null;
          close_time: string | null;
          is_closed: boolean;
        };
        Insert: {
          id?: string;
          business_id: string;
          day_of_week: number;
          open_time?: string | null;
          close_time?: string | null;
          is_closed?: boolean;
        };
        Update: Partial<Database['public']['Tables']['business_hours']['Insert']>;
      };
      faqs: {
        Row: {
          id: string;
          business_id: string;
          question: string;
          answer: string;
          order_index: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          business_id: string;
          question: string;
          answer: string;
          order_index?: number;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['faqs']['Insert']>;
      };
      customers: {
        Row: {
          id: string;
          business_id: string;
          phone: string;
          name: string | null;
          tags: Json;
          visit_count: number;
          total_spent: number;
          last_visit_at: string | null;
          status: 'active' | 'vip' | 'at_risk' | 'new';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          business_id: string;
          phone: string;
          name?: string | null;
          tags?: Json;
          visit_count?: number;
          total_spent?: number;
          last_visit_at?: string | null;
          status?: 'active' | 'vip' | 'at_risk' | 'new';
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['customers']['Insert']>;
      };
      conversations: {
        Row: {
          id: string;
          business_id: string;
          customer_id: string;
          status: 'bot' | 'human' | 'closed';
          last_message_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          business_id: string;
          customer_id: string;
          status?: 'bot' | 'human' | 'closed';
          last_message_at?: string;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['conversations']['Insert']>;
      };
      messages: {
        Row: {
          id: string;
          conversation_id: string;
          role: 'user' | 'assistant' | 'system';
          content: string;
          whatsapp_message_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          conversation_id: string;
          role: 'user' | 'assistant' | 'system';
          content: string;
          whatsapp_message_id?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['messages']['Insert']>;
      };
      bookings: {
        Row: {
          id: string;
          business_id: string;
          customer_id: string;
          service_id: string;
          scheduled_at: string;
          status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          business_id: string;
          customer_id: string;
          service_id: string;
          scheduled_at: string;
          status?: 'pending' | 'confirmed' | 'cancelled' | 'completed';
          notes?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['bookings']['Insert']>;
      };
    };
  };
}
