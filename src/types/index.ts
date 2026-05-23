import type { Database } from '@/lib/supabase/types';

export type Business = Database['public']['Tables']['businesses']['Row'];
export type BusinessInsert =
  Database['public']['Tables']['businesses']['Insert'];

export type Service = Database['public']['Tables']['services']['Row'];
export type ServiceInsert = Database['public']['Tables']['services']['Insert'];

export type BusinessHours =
  Database['public']['Tables']['business_hours']['Row'];

export type FAQ = Database['public']['Tables']['faqs']['Row'];

export type Customer = Database['public']['Tables']['customers']['Row'];

export type Conversation =
  Database['public']['Tables']['conversations']['Row'];

export type Message = Database['public']['Tables']['messages']['Row'];

export type Booking = Database['public']['Tables']['bookings']['Row'];

export type CustomerStatus = 'active' | 'vip' | 'at_risk' | 'new';
export type ConversationStatus = 'bot' | 'human' | 'closed';
export type BookingStatus = 'pending' | 'confirmed' | 'cancelled' | 'completed';
export type MessageRole = 'user' | 'assistant' | 'system';
