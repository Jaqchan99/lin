export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  public: {
    Tables: {
      cocktails: {
        Row: {
          id: string
          slug: string
          name: string
          intro: string
          category: string
          method: string[]
          flavor: Json
          taste: string | null
          inspiration: string | null
          story: string | null
          featured: boolean
          title_variant: string
          is_placeholder: boolean
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['cocktails']['Row'], 'id' | 'created_at' | 'updated_at'> & {
          id?: string
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['cocktails']['Insert']>
      }
      cocktail_ingredients: {
        Row: {
          id: string
          cocktail_id: string
          position: number
          measure: string | null
          name: string
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['cocktail_ingredients']['Row'], 'id' | 'created_at' | 'updated_at'> & {
          id?: string
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['cocktail_ingredients']['Insert']>
      }
      cocktail_artworks: {
        Row: {
          id: string
          cocktail_id: string
          kind: 'original_photo' | 'watercolor'
          storage_path: string
          alt_text: string | null
          mime_type: string
          byte_size: number | null
          width: number | null
          height: number | null
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['cocktail_artworks']['Row'], 'id' | 'created_at' | 'updated_at'> & {
          id?: string
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['cocktail_artworks']['Insert']>
      }
      cocktail_publications: {
        Row: {
          id: string
          cocktail_id: string
          status: 'draft' | 'published'
          published_at: string | null
          unpublished_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['cocktail_publications']['Row'], 'id' | 'created_at' | 'updated_at'> & {
          id?: string
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['cocktail_publications']['Insert']>
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
