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
      ad_support_history: {
        Row: {
          boost_created: boolean | null
          created_at: string
          id: string
          project_id: string | null
          reward_amount_ecoin: number | null
          user_id: string
          watched_at: string
        }
        ComputedFields: never
        Insert: {
          boost_created?: boolean | null
          created_at?: string
          id?: string
          project_id?: string | null
          reward_amount_ecoin?: number | null
          user_id: string
          watched_at?: string
        }
        Update: {
          boost_created?: boolean | null
          created_at?: string
          id?: string
          project_id?: string | null
          reward_amount_ecoin?: number | null
          user_id?: string
          watched_at?: string
        }
        Relationships: []
      }
      admin_actions: {
        Row: {
          action_type: string
          created_at: string
          details: Json | null
          id: string
          performed_by: string
          target_user: string | null
        }
        ComputedFields: never
        Insert: {
          action_type: string
          created_at?: string
          details?: Json | null
          id?: string
          performed_by: string
          target_user?: string | null
        }
        Update: {
          action_type?: string
          created_at?: string
          details?: Json | null
          id?: string
          performed_by?: string
          target_user?: string | null
        }
        Relationships: []
      }
      assets: {
        Row: {
          created_at: string | null
          exif_json: Json | null
          height: number | null
          id: string
          submission_id: string
          type: string
          uri: string
          width: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          exif_json?: Json | null
          height?: number | null
          id?: string
          submission_id: string
          type: string
          uri: string
          width?: number | null
        }
        Update: {
          created_at?: string | null
          exif_json?: Json | null
          height?: number | null
          id?: string
          submission_id?: string
          type?: string
          uri?: string
          width?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "assets_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "submissions"
            referencedColumns: ["id"]
          },
        ]
      }
      boost_subscriptions: {
        Row: {
          amount_usd: number
          auto_renew: boolean
          created_at: string
          expires_at: string
          id: string
          payment_method: string
          started_at: string
          status: string
          tier: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_usd?: number
          auto_renew?: boolean
          created_at?: string
          expires_at: string
          id?: string
          payment_method?: string
          started_at?: string
          status?: string
          tier?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount_usd?: number
          auto_renew?: boolean
          created_at?: string
          expires_at?: string
          id?: string
          payment_method?: string
          started_at?: string
          status?: string
          tier?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      boosts: {
        Row: {
          created_at: string
          expires_at: string | null
          id: string
          type: string
          user_id: string
          value: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string | null
          id?: string
          type: string
          user_id: string
          value?: number
        }
        Update: {
          created_at?: string
          expires_at?: string | null
          id?: string
          type?: string
          user_id?: string
          value?: number
        }
        Relationships: []
      }
      carbon_credit_batches: {
        Row: {
          actions_count: number
          buyer_info: Json | null
          certificate_number: string
          created_at: string
          id: string
          issued_at: string | null
          metadata: Json | null
          period_end: string
          period_start: string
          sale_price_usd: number | null
          sold_at: string | null
          status: string
          total_kg_co2: number
          updated_at: string
          user_count: number
        }
        ComputedFields: never
        Insert: {
          actions_count?: number
          buyer_info?: Json | null
          certificate_number: string
          created_at?: string
          id?: string
          issued_at?: string | null
          metadata?: Json | null
          period_end: string
          period_start: string
          sale_price_usd?: number | null
          sold_at?: string | null
          status?: string
          total_kg_co2?: number
          updated_at?: string
          user_count?: number
        }
        Update: {
          actions_count?: number
          buyer_info?: Json | null
          certificate_number?: string
          created_at?: string
          id?: string
          issued_at?: string | null
          metadata?: Json | null
          period_end?: string
          period_start?: string
          sale_price_usd?: number | null
          sold_at?: string | null
          status?: string
          total_kg_co2?: number
          updated_at?: string
          user_count?: number
        }
        Relationships: []
      }
      carbon_engine_runs: {
        Row: {
          actions_processed: number
          batches_created: number
          created_at: string
          error_message: string | null
          id: string
          metadata: Json | null
          period_end: string
          period_start: string
          run_date: string
          status: string
          total_kg_processed: number
          users_processed: number
        }
        ComputedFields: never
        Insert: {
          actions_processed?: number
          batches_created?: number
          created_at?: string
          error_message?: string | null
          id?: string
          metadata?: Json | null
          period_end: string
          period_start: string
          run_date?: string
          status?: string
          total_kg_processed?: number
          users_processed?: number
        }
        Update: {
          actions_processed?: number
          batches_created?: number
          created_at?: string
          error_message?: string | null
          id?: string
          metadata?: Json | null
          period_end?: string
          period_start?: string
          run_date?: string
          status?: string
          total_kg_processed?: number
          users_processed?: number
        }
        Relationships: []
      }
      continental_stats: {
        Row: {
          avg_mining_speed: number
          continent: string
          created_at: string
          id: string
          leading_country: string | null
          season_month: string
          total_co2_offset: number
          total_eco_mined: number
          total_users: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avg_mining_speed?: number
          continent: string
          created_at?: string
          id?: string
          leading_country?: string | null
          season_month: string
          total_co2_offset?: number
          total_eco_mined?: number
          total_users?: number
          updated_at?: string
        }
        Update: {
          avg_mining_speed?: number
          continent?: string
          created_at?: string
          id?: string
          leading_country?: string | null
          season_month?: string
          total_co2_offset?: number
          total_eco_mined?: number
          total_users?: number
          updated_at?: string
        }
        Relationships: []
      }
      daily_green_actions: {
        Row: {
          action_type: string
          created_at: string
          date: string
          ecoin_awarded: number
          gps_displacement_meters: number
          id: string
          multiplier: number
          updated_at: string
          user_id: string
          value: number
          verified: boolean
        }
        ComputedFields: never
        Insert: {
          action_type?: string
          created_at?: string
          date: string
          ecoin_awarded?: number
          gps_displacement_meters?: number
          id?: string
          multiplier?: number
          updated_at?: string
          user_id: string
          value?: number
          verified?: boolean
        }
        Update: {
          action_type?: string
          created_at?: string
          date?: string
          ecoin_awarded?: number
          gps_displacement_meters?: number
          id?: string
          multiplier?: number
          updated_at?: string
          user_id?: string
          value?: number
          verified?: boolean
        }
        Relationships: []
      }
      daily_supports: {
        Row: {
          day_key: string
          supported_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          day_key: string
          supported_at?: string
          user_id: string
        }
        Update: {
          day_key?: string
          supported_at?: string
          user_id?: string
        }
        Relationships: []
      }
      devices: {
        Row: {
          created_at: string
          device_key: string
          emulator_flag: boolean | null
          fingerprint: string | null
          id: string
          root_flag: boolean | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          device_key: string
          emulator_flag?: boolean | null
          fingerprint?: string | null
          id?: string
          root_flag?: boolean | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          device_key?: string
          emulator_flag?: boolean | null
          fingerprint?: string | null
          id?: string
          root_flag?: boolean | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      dividend_corporate_contributions: {
        Row: {
          company_name: string
          contribution_date: string
          contribution_ecoin: number
          created_at: string
          id: string
          logo_url: string | null
          pool_id: string | null
          updated_at: string
          website_url: string | null
        }
        ComputedFields: never
        Insert: {
          company_name: string
          contribution_date?: string
          contribution_ecoin?: number
          created_at?: string
          id?: string
          logo_url?: string | null
          pool_id?: string | null
          updated_at?: string
          website_url?: string | null
        }
        Update: {
          company_name?: string
          contribution_date?: string
          contribution_ecoin?: number
          created_at?: string
          id?: string
          logo_url?: string | null
          pool_id?: string | null
          updated_at?: string
          website_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "dividend_corporate_contributions_pool_id_fkey"
            columns: ["pool_id"]
            isOneToOne: false
            referencedRelation: "dividend_pool"
            referencedColumns: ["id"]
          },
        ]
      }
      dividend_distributions: {
        Row: {
          amount_ecoin: number
          created_at: string
          id: string
          month: string
          paid_at: string | null
          pool_id: string | null
          share_score: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_ecoin?: number
          created_at?: string
          id?: string
          month: string
          paid_at?: string | null
          pool_id?: string | null
          share_score?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          amount_ecoin?: number
          created_at?: string
          id?: string
          month?: string
          paid_at?: string | null
          pool_id?: string | null
          share_score?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dividend_distributions_pool_id_fkey"
            columns: ["pool_id"]
            isOneToOne: false
            referencedRelation: "dividend_pool"
            referencedColumns: ["id"]
          },
        ]
      }
      dividend_pool: {
        Row: {
          created_at: string
          distributed_at: string | null
          id: string
          month: string
          notes: string | null
          total_amount_ecoin: number
          total_eligible_users: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          distributed_at?: string | null
          id?: string
          month: string
          notes?: string | null
          total_amount_ecoin?: number
          total_eligible_users?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          distributed_at?: string | null
          id?: string
          month?: string
          notes?: string | null
          total_amount_ecoin?: number
          total_eligible_users?: number
          updated_at?: string
        }
        Relationships: []
      }
      eco_balances: {
        Row: {
          balance_points: number
          created_at: string
          lifetime_points: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          balance_points?: number
          created_at?: string
          lifetime_points?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          balance_points?: number
          created_at?: string
          lifetime_points?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      eco_ledger: {
        Row: {
          amount: number
          created_at: string
          id: string
          meta: Json | null
          session_id: string | null
          type: Database["public"]["Enums"]["ledger_type"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          meta?: Json | null
          session_id?: string | null
          type: Database["public"]["Enums"]["ledger_type"]
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          meta?: Json | null
          session_id?: string | null
          type?: Database["public"]["Enums"]["ledger_type"]
          user_id?: string
        }
        Relationships: []
      }
      ecohub_comments: {
        Row: {
          body: string
          created_at: string
          id: string
          is_visible: boolean
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          is_visible?: boolean
          post_id: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          is_visible?: boolean
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ecohub_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "ecohub_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ecohub_comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "leaderboard_global_mv"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ecohub_comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ecohub_follows: {
        Row: {
          created_at: string
          follower_id: string
          following_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          follower_id: string
          following_id: string
        }
        Update: {
          created_at?: string
          follower_id?: string
          following_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ecohub_follows_follower_id_fkey"
            columns: ["follower_id"]
            isOneToOne: false
            referencedRelation: "leaderboard_global_mv"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ecohub_follows_follower_id_fkey"
            columns: ["follower_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ecohub_follows_following_id_fkey"
            columns: ["following_id"]
            isOneToOne: false
            referencedRelation: "leaderboard_global_mv"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ecohub_follows_following_id_fkey"
            columns: ["following_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ecohub_likes: {
        Row: {
          created_at: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ecohub_likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "ecohub_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ecohub_likes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "leaderboard_global_mv"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ecohub_likes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ecohub_posts: {
        Row: {
          caption: string | null
          challenge_id: string | null
          comments_count: number
          created_at: string
          id: string
          is_visible: boolean
          likes_count: number
          linked_action_id: string | null
          media_thumbnail_url: string | null
          media_type: string
          media_url: string | null
          post_type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          caption?: string | null
          challenge_id?: string | null
          comments_count?: number
          created_at?: string
          id?: string
          is_visible?: boolean
          likes_count?: number
          linked_action_id?: string | null
          media_thumbnail_url?: string | null
          media_type?: string
          media_url?: string | null
          post_type: string
          user_id: string
        }
        Update: {
          caption?: string | null
          challenge_id?: string | null
          comments_count?: number
          created_at?: string
          id?: string
          is_visible?: boolean
          likes_count?: number
          linked_action_id?: string | null
          media_thumbnail_url?: string | null
          media_type?: string
          media_url?: string | null
          post_type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ecohub_posts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "leaderboard_global_mv"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ecohub_posts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ecoin_purchases: {
        Row: {
          admin_notes: string | null
          amount_usd: number
          created_at: string
          ecoin_amount: number
          id: string
          payment_method: string
          screenshot_url: string | null
          status: string
          tx_hash: string | null
          updated_at: string
          user_id: string
          wallet_address: string | null
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          amount_usd: number
          created_at?: string
          ecoin_amount: number
          id?: string
          payment_method?: string
          screenshot_url?: string | null
          status?: string
          tx_hash?: string | null
          updated_at?: string
          user_id: string
          wallet_address?: string | null
        }
        Update: {
          admin_notes?: string | null
          amount_usd?: number
          created_at?: string
          ecoin_amount?: number
          id?: string
          payment_method?: string
          screenshot_url?: string | null
          status?: string
          tx_hash?: string | null
          updated_at?: string
          user_id?: string
          wallet_address?: string | null
        }
        Relationships: []
      }
      fuel_redemptions: {
        Row: {
          country_code: string
          created_at: string
          ecoin_amount: number
          expires_at: string
          fuel_price_at_redemption: number
          id: string
          liters: number
          partner_station_id: string | null
          status: string
          subsidy_rate: number
          updated_at: string
          user_id: string
          verified_at: string | null
          verified_by: string | null
          voucher_code: string
        }
        ComputedFields: never
        Insert: {
          country_code: string
          created_at?: string
          ecoin_amount: number
          expires_at?: string
          fuel_price_at_redemption: number
          id?: string
          liters: number
          partner_station_id?: string | null
          status?: string
          subsidy_rate: number
          updated_at?: string
          user_id: string
          verified_at?: string | null
          verified_by?: string | null
          voucher_code: string
        }
        Update: {
          country_code?: string
          created_at?: string
          ecoin_amount?: number
          expires_at?: string
          fuel_price_at_redemption?: number
          id?: string
          liters?: number
          partner_station_id?: string | null
          status?: string
          subsidy_rate?: number
          updated_at?: string
          user_id?: string
          verified_at?: string | null
          verified_by?: string | null
          voucher_code?: string
        }
        Relationships: [
          {
            foreignKeyName: "fuel_redemptions_partner_station_id_fkey"
            columns: ["partner_station_id"]
            isOneToOne: false
            referencedRelation: "partner_stations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fuel_redemptions_partner_station_id_fkey"
            columns: ["partner_station_id"]
            isOneToOne: false
            referencedRelation: "partner_stations_public"
            referencedColumns: ["id"]
          },
        ]
      }
      fuel_subsidy_rates: {
        Row: {
          country_code: string
          country_name: string
          created_at: string
          currency_code: string
          ecoin_per_liter: number
          fuel_price_usd: number
          id: string
          is_active: boolean
          region: string
          subsidy_percent: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          country_code: string
          country_name: string
          created_at?: string
          currency_code?: string
          ecoin_per_liter?: number
          fuel_price_usd?: number
          id?: string
          is_active?: boolean
          region?: string
          subsidy_percent?: number
          updated_at?: string
        }
        Update: {
          country_code?: string
          country_name?: string
          created_at?: string
          currency_code?: string
          ecoin_per_liter?: number
          fuel_price_usd?: number
          id?: string
          is_active?: boolean
          region?: string
          subsidy_percent?: number
          updated_at?: string
        }
        Relationships: []
      }
      gigs: {
        Row: {
          active: boolean | null
          created_at: string | null
          description: string
          id: string
          reward_max: number
          reward_min: number
          slug: string
          title: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean | null
          created_at?: string | null
          description: string
          id?: string
          reward_max: number
          reward_min: number
          slug: string
          title: string
        }
        Update: {
          active?: boolean | null
          created_at?: string | null
          description?: string
          id?: string
          reward_max?: number
          reward_min?: number
          slug?: string
          title?: string
        }
        Relationships: []
      }
      green_journeys: {
        Row: {
          avg_speed_kmh: number
          classification: string
          created_at: string
          distance_meters: number
          duration_seconds: number
          ecoin_awarded: number
          ended_at: string | null
          id: string
          max_speed_kmh: number
          multiplier_applied: number
          route_points: NonNullable<Json>
          started_at: string
          sustained_transit_seconds: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          avg_speed_kmh?: number
          classification?: string
          created_at?: string
          distance_meters?: number
          duration_seconds?: number
          ecoin_awarded?: number
          ended_at?: string | null
          id?: string
          max_speed_kmh?: number
          multiplier_applied?: number
          route_points?: NonNullable<Json>
          started_at?: string
          sustained_transit_seconds?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          avg_speed_kmh?: number
          classification?: string
          created_at?: string
          distance_meters?: number
          duration_seconds?: number
          ecoin_awarded?: number
          ended_at?: string | null
          id?: string
          max_speed_kmh?: number
          multiplier_applied?: number
          route_points?: NonNullable<Json>
          started_at?: string
          sustained_transit_seconds?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      leaderboard_archive: {
        Row: {
          archived_at: string
          badge_earned: string | null
          co2_offset: number
          continent: string | null
          country: string | null
          created_at: string
          global_rank: number | null
          id: string
          mining_rate: number
          regional_rank: number | null
          reward_boost: number | null
          season_month: string
          total_mined: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string
          badge_earned?: string | null
          co2_offset?: number
          continent?: string | null
          country?: string | null
          created_at?: string
          global_rank?: number | null
          id?: string
          mining_rate?: number
          regional_rank?: number | null
          reward_boost?: number | null
          season_month: string
          total_mined?: number
          user_id: string
        }
        Update: {
          archived_at?: string
          badge_earned?: string | null
          co2_offset?: number
          continent?: string | null
          country?: string | null
          created_at?: string
          global_rank?: number | null
          id?: string
          mining_rate?: number
          regional_rank?: number | null
          reward_boost?: number | null
          season_month?: string
          total_mined?: number
          user_id?: string
        }
        Relationships: []
      }
      leaderboard_current: {
        Row: {
          co2_offset: number
          continent: string | null
          country: string | null
          created_at: string
          global_rank: number | null
          id: string
          mining_rate: number
          regional_rank: number | null
          season_month: string
          total_mined: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          co2_offset?: number
          continent?: string | null
          country?: string | null
          created_at?: string
          global_rank?: number | null
          id?: string
          mining_rate?: number
          regional_rank?: number | null
          season_month: string
          total_mined?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          co2_offset?: number
          continent?: string | null
          country?: string | null
          created_at?: string
          global_rank?: number | null
          id?: string
          mining_rate?: number
          regional_rank?: number | null
          season_month?: string
          total_mined?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      manual_payments: {
        Row: {
          amount: number
          created_at: string
          currency: string
          ecoin_amount: number
          id: string
          notes: string | null
          payment_type: string
          screenshot_url: string | null
          status: string
          tx_hash: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          currency?: string
          ecoin_amount?: number
          id?: string
          notes?: string | null
          payment_type?: string
          screenshot_url?: string | null
          status?: string
          tx_hash?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          currency?: string
          ecoin_amount?: number
          id?: string
          notes?: string | null
          payment_type?: string
          screenshot_url?: string | null
          status?: string
          tx_hash?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      mining_checkins: {
        Row: {
          checked_in_at: string
          day_key: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          checked_in_at?: string
          day_key: string
          user_id: string
        }
        Update: {
          checked_in_at?: string
          day_key?: string
          user_id?: string
        }
        Relationships: []
      }
      mining_configs: {
        Row: {
          base_rate_per_hour: number
          boost_duration_minutes: number
          boost_multiplier: number
          created_at: string
          daily_cap_points: number
          emission_year: number
          id: string
          interstitial_freq_end: number
          interstitial_freq_start: number
          lifetime_cap_points: number | null
          max_boosts_per_session: number
          min_withdraw_points: number
          rewarded_cooldown_minutes: number
          seasonal_multiplier: number
          session_length_hours: number
          streak_cap_pct: number
          streak_step_pct: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          base_rate_per_hour?: number
          boost_duration_minutes?: number
          boost_multiplier?: number
          created_at?: string
          daily_cap_points?: number
          emission_year?: number
          id?: string
          interstitial_freq_end?: number
          interstitial_freq_start?: number
          lifetime_cap_points?: number | null
          max_boosts_per_session?: number
          min_withdraw_points?: number
          rewarded_cooldown_minutes?: number
          seasonal_multiplier?: number
          session_length_hours?: number
          streak_cap_pct?: number
          streak_step_pct?: number
          updated_at?: string
        }
        Update: {
          base_rate_per_hour?: number
          boost_duration_minutes?: number
          boost_multiplier?: number
          created_at?: string
          daily_cap_points?: number
          emission_year?: number
          id?: string
          interstitial_freq_end?: number
          interstitial_freq_start?: number
          lifetime_cap_points?: number | null
          max_boosts_per_session?: number
          min_withdraw_points?: number
          rewarded_cooldown_minutes?: number
          seasonal_multiplier?: number
          session_length_hours?: number
          streak_cap_pct?: number
          streak_step_pct?: number
          updated_at?: string
        }
        Relationships: []
      }
      mining_sessions: {
        Row: {
          boost_multiplier: number
          created_at: string
          device_id: string
          earned_points: number
          ends_at: string
          finished_at: string | null
          id: string
          last_heartbeat: string
          mining_session_number: number
          session_token_hash: string
          started_at: string
          status: Database["public"]["Enums"]["session_status"]
          streak_day: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          boost_multiplier?: number
          created_at?: string
          device_id: string
          earned_points?: number
          ends_at: string
          finished_at?: string | null
          id?: string
          last_heartbeat?: string
          mining_session_number?: number
          session_token_hash: string
          started_at?: string
          status?: Database["public"]["Enums"]["session_status"]
          streak_day?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          boost_multiplier?: number
          created_at?: string
          device_id?: string
          earned_points?: number
          ends_at?: string
          finished_at?: string | null
          id?: string
          last_heartbeat?: string
          mining_session_number?: number
          session_token_hash?: string
          started_at?: string
          status?: Database["public"]["Enums"]["session_status"]
          streak_day?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mining_sessions_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "devices"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_events: {
        Row: {
          channel: string | null
          created_at: string
          event_type: string
          id: string
          meta: Json | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          channel?: string | null
          created_at?: string
          event_type: string
          id?: string
          meta?: Json | null
          user_id: string
        }
        Update: {
          channel?: string | null
          created_at?: string
          event_type?: string
          id?: string
          meta?: Json | null
          user_id?: string
        }
        Relationships: []
      }
      ops_events: {
        Row: {
          action: string
          actor: string | null
          after_summary: Json | null
          before_summary: Json | null
          created_at: string
          entity: string
          entity_id: string | null
          id: number
          reason: string | null
          record_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor?: string | null
          after_summary?: Json | null
          before_summary?: Json | null
          created_at?: string
          entity: string
          entity_id?: string | null
          id?: never
          reason?: string | null
          record_id?: string | null
        }
        Update: {
          action?: string
          actor?: string | null
          after_summary?: Json | null
          before_summary?: Json | null
          created_at?: string
          entity?: string
          entity_id?: string | null
          id?: never
          reason?: string | null
          record_id?: string | null
        }
        Relationships: []
      }
      ops_evidence: {
        Row: {
          created_at: string
          file_name: string
          file_path: string
          id: string
          mime: string | null
          record_id: string
          sha256: string | null
          size_bytes: number | null
          uploaded_by: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          file_name: string
          file_path: string
          id?: string
          mime?: string | null
          record_id: string
          sha256?: string | null
          size_bytes?: number | null
          uploaded_by?: string
        }
        Update: {
          created_at?: string
          file_name?: string
          file_path?: string
          id?: string
          mime?: string | null
          record_id?: string
          sha256?: string | null
          size_bytes?: number | null
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "ops_evidence_record_id_fkey"
            columns: ["record_id"]
            isOneToOne: false
            referencedRelation: "ops_records"
            referencedColumns: ["id"]
          },
        ]
      }
      ops_flags: {
        Row: {
          confidence: number | null
          created_at: string
          created_by: string | null
          explanation: string
          id: string
          kind: string
          origin: string
          record_id: string
          resolution_reason: string | null
          resolved_at: string | null
          resolved_by: string | null
          severity: string
          source_record_ids: string[]
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          confidence?: number | null
          created_at?: string
          created_by?: string | null
          explanation: string
          id?: string
          kind: string
          origin: string
          record_id: string
          resolution_reason?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          severity: string
          source_record_ids?: string[]
          status?: string
          updated_at?: string
        }
        Update: {
          confidence?: number | null
          created_at?: string
          created_by?: string | null
          explanation?: string
          id?: string
          kind?: string
          origin?: string
          record_id?: string
          resolution_reason?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          severity?: string
          source_record_ids?: string[]
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ops_flags_record_id_fkey"
            columns: ["record_id"]
            isOneToOne: false
            referencedRelation: "ops_records"
            referencedColumns: ["id"]
          },
        ]
      }
      ops_opportunities: {
        Row: {
          confidence: number | null
          created_at: string
          created_by: string | null
          demand_source_reference: string | null
          description: string | null
          estimate_currency: string | null
          estimated_value: number | null
          id: string
          is_estimate: boolean
          is_test: boolean
          origin: string
          record_ids: string[]
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          confidence?: number | null
          created_at?: string
          created_by?: string | null
          demand_source_reference?: string | null
          description?: string | null
          estimate_currency?: string | null
          estimated_value?: number | null
          id?: string
          is_estimate?: boolean
          is_test?: boolean
          origin?: string
          record_ids?: string[]
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          confidence?: number | null
          created_at?: string
          created_by?: string | null
          demand_source_reference?: string | null
          description?: string | null
          estimate_currency?: string | null
          estimated_value?: number | null
          id?: string
          is_estimate?: boolean
          is_test?: boolean
          origin?: string
          record_ids?: string[]
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      ops_records: {
        Row: {
          assigned_officer: string | null
          assigned_reviewer: string | null
          assurance_level: string
          contact: string | null
          costs: number | null
          county: string | null
          created_at: string
          created_by: string | null
          description: string | null
          event_date: string | null
          follow_up_action: string | null
          follow_up_due: string | null
          id: string
          is_test: boolean
          lat: number | null
          lng: number | null
          location_text: string | null
          next_action: string | null
          organisation: string | null
          original_submission: Json | null
          process: string | null
          purpose: string | null
          quantity: number | null
          quantity_unit: string | null
          record_type: string
          responsible_person: string | null
          revenue: number | null
          source: string
          status: string
          status_reason: string | null
          submitter_user_id: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_officer?: string | null
          assigned_reviewer?: string | null
          assurance_level?: string
          contact?: string | null
          costs?: number | null
          county?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          event_date?: string | null
          follow_up_action?: string | null
          follow_up_due?: string | null
          id?: string
          is_test?: boolean
          lat?: number | null
          lng?: number | null
          location_text?: string | null
          next_action?: string | null
          organisation?: string | null
          original_submission?: Json | null
          process?: string | null
          purpose?: string | null
          quantity?: number | null
          quantity_unit?: string | null
          record_type: string
          responsible_person?: string | null
          revenue?: number | null
          source: string
          status?: string
          status_reason?: string | null
          submitter_user_id?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          assigned_officer?: string | null
          assigned_reviewer?: string | null
          assurance_level?: string
          contact?: string | null
          costs?: number | null
          county?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          event_date?: string | null
          follow_up_action?: string | null
          follow_up_due?: string | null
          id?: string
          is_test?: boolean
          lat?: number | null
          lng?: number | null
          location_text?: string | null
          next_action?: string | null
          organisation?: string | null
          original_submission?: Json | null
          process?: string | null
          purpose?: string | null
          quantity?: number | null
          quantity_unit?: string | null
          record_type?: string
          responsible_person?: string | null
          revenue?: number | null
          source?: string
          status?: string
          status_reason?: string | null
          submitter_user_id?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      ops_staff_roles: {
        Row: {
          created_at: string
          granted_by: string | null
          id: string
          role: Database["public"]["Enums"]["ops_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          granted_by?: string | null
          id?: string
          role: Database["public"]["Enums"]["ops_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          granted_by?: string | null
          id?: string
          role?: Database["public"]["Enums"]["ops_role"]
          user_id?: string
        }
        Relationships: []
      }
      partner_stations: {
        Row: {
          address: string | null
          city: string | null
          contact_phone: string | null
          country_code: string
          created_at: string
          id: string
          is_active: boolean
          name: string
          owner_user_id: string
          total_redemptions: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          city?: string | null
          contact_phone?: string | null
          country_code: string
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          owner_user_id: string
          total_redemptions?: number
          updated_at?: string
        }
        Update: {
          address?: string | null
          city?: string | null
          contact_phone?: string | null
          country_code?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          owner_user_id?: string
          total_redemptions?: number
          updated_at?: string
        }
        Relationships: []
      }
      payouts: {
        Row: {
          amount: number
          created_at: string | null
          id: string
          status: string
          submission_id: string
          tx_hash: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string | null
          id?: string
          status?: string
          submission_id: string
          tx_hash?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string | null
          id?: string
          status?: string
          submission_id?: string
          tx_hash?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payouts_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "submissions"
            referencedColumns: ["id"]
          },
        ]
      }
      phone_verifications: {
        Row: {
          attempts: number
          created_at: string
          expires_at: string
          phone_e164: string
          updated_at: string
          user_id: string
          verification_code: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          created_at?: string
          expires_at: string
          phone_e164: string
          updated_at?: string
          user_id: string
          verification_code: string
        }
        Update: {
          attempts?: number
          created_at?: string
          expires_at?: string
          phone_e164?: string
          updated_at?: string
          user_id?: string
          verification_code?: string
        }
        Relationships: []
      }
      planting_records: {
        Row: {
          created_at: string
          ecoin_awarded: number
          followup_due_at: string
          followup_photo_url: string | null
          followup_submitted_at: string | null
          gps_lat: number
          gps_lng: number
          id: string
          photo_hash: string
          photo_url: string
          planted_at: string
          rejection_reason: string | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ecoin_awarded?: number
          followup_due_at?: string
          followup_photo_url?: string | null
          followup_submitted_at?: string | null
          gps_lat: number
          gps_lng: number
          id?: string
          photo_hash: string
          photo_url: string
          planted_at?: string
          rejection_reason?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          ecoin_awarded?: number
          followup_due_at?: string
          followup_photo_url?: string | null
          followup_submitted_at?: string | null
          gps_lat?: number
          gps_lng?: number
          id?: string
          photo_hash?: string
          photo_url?: string
          planted_at?: string
          rejection_reason?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          country: string | null
          created_at: string
          first_name: string | null
          full_name: string | null
          id: string
          last_name: string | null
          preferences: Json | null
          recovery_phone: string | null
          referral_code: string | null
          timezone: string | null
          timezone_last_changed_at: string | null
          updated_at: string
          username: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          country?: string | null
          created_at?: string
          first_name?: string | null
          full_name?: string | null
          id: string
          last_name?: string | null
          preferences?: Json | null
          recovery_phone?: string | null
          referral_code?: string | null
          timezone?: string | null
          timezone_last_changed_at?: string | null
          updated_at?: string
          username?: string | null
        }
        Update: {
          avatar_url?: string | null
          country?: string | null
          created_at?: string
          first_name?: string | null
          full_name?: string | null
          id?: string
          last_name?: string | null
          preferences?: Json | null
          recovery_phone?: string | null
          referral_code?: string | null
          timezone?: string | null
          timezone_last_changed_at?: string | null
          updated_at?: string
          username?: string | null
        }
        Relationships: []
      }
      project_support_events: {
        Row: {
          ad_shown: boolean
          id: string
          project_id: string
          reason: string
          supported_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ad_shown?: boolean
          id?: string
          project_id: string
          reason?: string
          supported_at?: string
          user_id: string
        }
        Update: {
          ad_shown?: boolean
          id?: string
          project_id?: string
          reason?: string
          supported_at?: string
          user_id?: string
        }
        Relationships: []
      }
      purchase_orders: {
        Row: {
          amount_usd: number
          bonus_tokens: number
          created_at: string
          eco_tokens: number
          email: string
          ethereum_address: string
          id: string
          payment_confirmed: boolean | null
          payment_method: string
          tokens_allocated: boolean | null
          transaction_hash: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount_usd: number
          bonus_tokens?: number
          created_at?: string
          eco_tokens: number
          email: string
          ethereum_address: string
          id?: string
          payment_confirmed?: boolean | null
          payment_method: string
          tokens_allocated?: boolean | null
          transaction_hash?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          amount_usd?: number
          bonus_tokens?: number
          created_at?: string
          eco_tokens?: number
          email?: string
          ethereum_address?: string
          id?: string
          payment_confirmed?: boolean | null
          payment_method?: string
          tokens_allocated?: boolean | null
          transaction_hash?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      rate_limit_log: {
        Row: {
          action: string
          created_at: string
          endpoint: string | null
          id: string
          ip_address: unknown
          requests_count: number | null
          user_id: string | null
          window_start: string
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          endpoint?: string | null
          id?: string
          ip_address?: unknown
          requests_count?: number | null
          user_id?: string | null
          window_start?: string
        }
        Update: {
          action?: string
          created_at?: string
          endpoint?: string | null
          id?: string
          ip_address?: unknown
          requests_count?: number | null
          user_id?: string | null
          window_start?: string
        }
        Relationships: []
      }
      referrals: {
        Row: {
          created_at: string
          id: string
          invitee_id: string
          inviter_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          invitee_id: string
          inviter_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          invitee_id?: string
          inviter_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      reviews: {
        Row: {
          comments: string | null
          created_at: string | null
          decision: string
          editor_id: string
          id: string
          submission_id: string
        }
        ComputedFields: never
        Insert: {
          comments?: string | null
          created_at?: string | null
          decision: string
          editor_id: string
          id?: string
          submission_id: string
        }
        Update: {
          comments?: string | null
          created_at?: string | null
          decision?: string
          editor_id?: string
          id?: string
          submission_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "submissions"
            referencedColumns: ["id"]
          },
        ]
      }
      security_audit_log: {
        Row: {
          action: string
          created_at: string
          id: string
          ip_address: unknown
          new_values: Json | null
          old_values: Json | null
          record_id: string | null
          table_name: string | null
          user_agent: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          id?: string
          ip_address?: unknown
          new_values?: Json | null
          old_values?: Json | null
          record_id?: string | null
          table_name?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          id?: string
          ip_address?: unknown
          new_values?: Json | null
          old_values?: Json | null
          record_id?: string | null
          table_name?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      sensors: {
        Row: {
          id: string
          reading_type: string
          recorded_at: string | null
          source: string
          submission_id: string
          unit: string
          value: number
        }
        ComputedFields: never
        Insert: {
          id?: string
          reading_type: string
          recorded_at?: string | null
          source: string
          submission_id: string
          unit: string
          value: number
        }
        Update: {
          id?: string
          reading_type?: string
          recorded_at?: string | null
          source?: string
          submission_id?: string
          unit?: string
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "sensors_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "submissions"
            referencedColumns: ["id"]
          },
        ]
      }
      streak_events: {
        Row: {
          created_at: string
          event_date: string
          event_source: string
          id: string
          meta: Json | null
          streak_type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_date: string
          event_source: string
          id?: string
          meta?: Json | null
          streak_type: string
          user_id: string
        }
        Update: {
          created_at?: string
          event_date?: string
          event_source?: string
          id?: string
          meta?: Json | null
          streak_type?: string
          user_id?: string
        }
        Relationships: []
      }
      submissions: {
        Row: {
          created_at: string | null
          gig_id: string
          id: string
          impact_value: number | null
          location_geojson: Json | null
          metadata: Json | null
          notes_editor: string | null
          notes_user: string | null
          quality_score: number | null
          reward_assigned: number | null
          started_at: string | null
          status: string
          submitted_at: string | null
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          gig_id: string
          id?: string
          impact_value?: number | null
          location_geojson?: Json | null
          metadata?: Json | null
          notes_editor?: string | null
          notes_user?: string | null
          quality_score?: number | null
          reward_assigned?: number | null
          started_at?: string | null
          status?: string
          submitted_at?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          gig_id?: string
          id?: string
          impact_value?: number | null
          location_geojson?: Json | null
          metadata?: Json | null
          notes_editor?: string | null
          notes_user?: string | null
          quality_score?: number | null
          reward_assigned?: number | null
          started_at?: string | null
          status?: string
          submitted_at?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "submissions_gig_id_fkey"
            columns: ["gig_id"]
            isOneToOne: false
            referencedRelation: "gigs"
            referencedColumns: ["id"]
          },
        ]
      }
      transactions: {
        Row: {
          amount: number
          created_at: string
          description: string | null
          id: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          description?: string | null
          id?: string
          type: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          description?: string | null
          id?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      user_badges: {
        Row: {
          badge_name: string
          badge_type: string
          created_at: string
          expires_at: string | null
          id: string
          is_active: boolean
          season_earned: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          badge_name: string
          badge_type: string
          created_at?: string
          expires_at?: string | null
          id?: string
          is_active?: boolean
          season_earned: string
          user_id: string
        }
        Update: {
          badge_name?: string
          badge_type?: string
          created_at?: string
          expires_at?: string | null
          id?: string
          is_active?: boolean
          season_earned?: string
          user_id?: string
        }
        Relationships: []
      }
      user_carbon_contributions: {
        Row: {
          actions_count: number
          batch_id: string | null
          created_at: string
          id: string
          kg_co2: number
          period_end: string
          period_start: string
          recycling_kg: number
          steps_kg: number
          transport_kg: number
          trees_kg: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          actions_count?: number
          batch_id?: string | null
          created_at?: string
          id?: string
          kg_co2?: number
          period_end: string
          period_start: string
          recycling_kg?: number
          steps_kg?: number
          transport_kg?: number
          trees_kg?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          actions_count?: number
          batch_id?: string | null
          created_at?: string
          id?: string
          kg_co2?: number
          period_end?: string
          period_start?: string
          recycling_kg?: number
          steps_kg?: number
          transport_kg?: number
          trees_kg?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_carbon_contributions_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "carbon_credit_batches"
            referencedColumns: ["id"]
          },
        ]
      }
      user_earnings: {
        Row: {
          amount_usd: number
          created_at: string
          id: string
          project_id: string | null
          source: string
          status: string
          transaction_type: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_usd?: number
          created_at?: string
          id?: string
          project_id?: string | null
          source?: string
          status?: string
          transaction_type?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount_usd?: number
          created_at?: string
          id?: string
          project_id?: string | null
          source?: string
          status?: string
          transaction_type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_mining_boosts: {
        Row: {
          boost_expires_at: string | null
          boost_multiplier: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          boost_expires_at?: string | null
          boost_multiplier?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          boost_expires_at?: string | null
          boost_multiplier?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_mining_status: {
        Row: {
          created_at: string
          email_enabled: boolean
          is_mining: boolean
          last_activity_at: string
          last_checkin_day_key: string | null
          last_mining_ended_at: string | null
          last_mining_started_at: string | null
          last_nudge_channel: string | null
          last_nudge_sent_at: string | null
          mining_day_anchor_date: string | null
          mining_end_at: string | null
          mining_session_ends_at: string | null
          mining_session_number: number | null
          mining_session_started_at: string | null
          phone_e164: string | null
          phone_verified: boolean
          push_enabled: boolean
          sms_enabled: boolean
          timezone: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email_enabled?: boolean
          is_mining?: boolean
          last_activity_at?: string
          last_checkin_day_key?: string | null
          last_mining_ended_at?: string | null
          last_mining_started_at?: string | null
          last_nudge_channel?: string | null
          last_nudge_sent_at?: string | null
          mining_day_anchor_date?: string | null
          mining_end_at?: string | null
          mining_session_ends_at?: string | null
          mining_session_number?: number | null
          mining_session_started_at?: string | null
          phone_e164?: string | null
          phone_verified?: boolean
          push_enabled?: boolean
          sms_enabled?: boolean
          timezone?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email_enabled?: boolean
          is_mining?: boolean
          last_activity_at?: string
          last_checkin_day_key?: string | null
          last_mining_ended_at?: string | null
          last_mining_started_at?: string | null
          last_nudge_channel?: string | null
          last_nudge_sent_at?: string | null
          mining_day_anchor_date?: string | null
          mining_end_at?: string | null
          mining_session_ends_at?: string | null
          mining_session_number?: number | null
          mining_session_started_at?: string | null
          phone_e164?: string | null
          phone_verified?: boolean
          push_enabled?: boolean
          sms_enabled?: boolean
          timezone?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_push_tokens: {
        Row: {
          created_at: string
          id: string
          last_seen_at: string
          platform: string
          token: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_seen_at?: string
          platform: string
          token: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          last_seen_at?: string
          platform?: string
          token?: string
          user_id?: string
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
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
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
      user_streaks: {
        Row: {
          broken_at: string | null
          created_at: string
          current_streak_days: number
          id: string
          impact_streak_best: number
          impact_streak_current: number
          impact_streak_last_counted_date: string | null
          is_broken: boolean
          last_activity_at: string
          last_ad_watched_at: string | null
          last_mined_day: string | null
          last_mined_day_key: string | null
          last_recovery_used_at: string | null
          last_session_ended_at: string | null
          mining_streak_best: number
          mining_streak_last_counted_date: string | null
          missed_day_key: string | null
          recovery_count: number | null
          recovery_deadline: string | null
          recovery_used_for_day_key: string | null
          streak_before_break: number | null
          streak_freezes_available: number
          streak_started_at: string
          streak_status: string
          timezone: string | null
          timezone_last_changed_at: string | null
          total_restorations: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          broken_at?: string | null
          created_at?: string
          current_streak_days?: number
          id?: string
          impact_streak_best?: number
          impact_streak_current?: number
          impact_streak_last_counted_date?: string | null
          is_broken?: boolean
          last_activity_at?: string
          last_ad_watched_at?: string | null
          last_mined_day?: string | null
          last_mined_day_key?: string | null
          last_recovery_used_at?: string | null
          last_session_ended_at?: string | null
          mining_streak_best?: number
          mining_streak_last_counted_date?: string | null
          missed_day_key?: string | null
          recovery_count?: number | null
          recovery_deadline?: string | null
          recovery_used_for_day_key?: string | null
          streak_before_break?: number | null
          streak_freezes_available?: number
          streak_started_at?: string
          streak_status?: string
          timezone?: string | null
          timezone_last_changed_at?: string | null
          total_restorations?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          broken_at?: string | null
          created_at?: string
          current_streak_days?: number
          id?: string
          impact_streak_best?: number
          impact_streak_current?: number
          impact_streak_last_counted_date?: string | null
          is_broken?: boolean
          last_activity_at?: string
          last_ad_watched_at?: string | null
          last_mined_day?: string | null
          last_mined_day_key?: string | null
          last_recovery_used_at?: string | null
          last_session_ended_at?: string | null
          mining_streak_best?: number
          mining_streak_last_counted_date?: string | null
          missed_day_key?: string | null
          recovery_count?: number | null
          recovery_deadline?: string | null
          recovery_used_for_day_key?: string | null
          streak_before_break?: number | null
          streak_freezes_available?: number
          streak_started_at?: string
          streak_status?: string
          timezone?: string | null
          timezone_last_changed_at?: string | null
          total_restorations?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_streaks_simple: {
        Row: {
          best_streak: number
          current_streak_days: number
          is_broken: boolean
          last_mined_day_key: string | null
          recovery_count: number
          recovery_deadline: string | null
          streak_freezes_available: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          best_streak?: number
          current_streak_days?: number
          is_broken?: boolean
          last_mined_day_key?: string | null
          recovery_count?: number
          recovery_deadline?: string | null
          streak_freezes_available?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          best_streak?: number
          current_streak_days?: number
          is_broken?: boolean
          last_mined_day_key?: string | null
          recovery_count?: number
          recovery_deadline?: string | null
          streak_freezes_available?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_usd_balances: {
        Row: {
          available_balance: number
          created_at: string
          total_earned: number
          total_withdrawn: number
          updated_at: string
          user_id: string
          withdrawal_details: Json | null
          withdrawal_method: string | null
        }
        ComputedFields: never
        Insert: {
          available_balance?: number
          created_at?: string
          total_earned?: number
          total_withdrawn?: number
          updated_at?: string
          user_id: string
          withdrawal_details?: Json | null
          withdrawal_method?: string | null
        }
        Update: {
          available_balance?: number
          created_at?: string
          total_earned?: number
          total_withdrawn?: number
          updated_at?: string
          user_id?: string
          withdrawal_details?: Json | null
          withdrawal_method?: string | null
        }
        Relationships: []
      }
      users: {
        Row: {
          created_at: string | null
          email: string | null
          id: string
          level: number | null
          mining_rate: number | null
          name: string | null
          phone: string | null
          referral_code: string | null
          referred_by: string | null
          reputation_score: number | null
          wallet_address: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          email?: string | null
          id?: string
          level?: number | null
          mining_rate?: number | null
          name?: string | null
          phone?: string | null
          referral_code?: string | null
          referred_by?: string | null
          reputation_score?: number | null
          wallet_address?: string | null
        }
        Update: {
          created_at?: string | null
          email?: string | null
          id?: string
          level?: number | null
          mining_rate?: number | null
          name?: string | null
          phone?: string | null
          referral_code?: string | null
          referred_by?: string | null
          reputation_score?: number | null
          wallet_address?: string | null
        }
        Relationships: []
      }
      withdrawals: {
        Row: {
          amount: number
          created_at: string
          destination_wallet: string
          id: string
          notes: string | null
          processed_at: string | null
          requested_at: string
          status: string
          transaction_hash: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          destination_wallet: string
          id?: string
          notes?: string | null
          processed_at?: string | null
          requested_at?: string
          status?: string
          transaction_hash?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          destination_wallet?: string
          id?: string
          notes?: string | null
          processed_at?: string | null
          requested_at?: string
          status?: string
          transaction_hash?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      leaderboard_global_mv: {
        Row: {
          avatar_url: string | null
          balance_points: number | null
          country: string | null
          first_name: string | null
          full_name: string | null
          id: string | null
          rank: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      partner_stations_public: {
        Row: {
          address: string | null
          city: string | null
          country_code: string | null
          created_at: string | null
          id: string | null
          is_active: boolean | null
          name: string | null
          owner_user_id: string | null
          total_redemptions: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          city?: string | null
          country_code?: string | null
          created_at?: string | null
          id?: string | null
          is_active?: boolean | null
          name?: string | null
          owner_user_id?: string | null
          total_redemptions?: number | null
          updated_at?: string | null
        }
        Update: {
          address?: string | null
          city?: string | null
          country_code?: string | null
          created_at?: string | null
          id?: string | null
          is_active?: boolean | null
          name?: string | null
          owner_user_id?: string | null
          total_redemptions?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      calculate_mining_rate: {
        Args: { user_id_param: string }
        Returns: number
      }
      check_streak_decay: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      end_mining_session_atomic: {
        Args: {
          p_finished_at: string
          p_points_earned: number
          p_session_id: string
          p_user_id: string
        }
        Returns: Json
      }
      generate_referral_code: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_carbon_credit_stats: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_leaderboard_regional: {
        Args: { p_country: string; p_limit?: number; p_season_month: string }
        Returns: {
          avatar_url: string
          co2_offset: number
          continent: string
          country: string
          first_name: string
          full_name: string
          global_rank: number
          id: string
          mining_rate: number
          regional_rank: number
          total_mined: number
          user_id: string
        }[]
      }
      get_leaderboard_top: {
        Args: { p_limit?: number; p_season_month: string }
        Returns: {
          avatar_url: string
          co2_offset: number
          continent: string
          country: string
          first_name: string
          full_name: string
          global_rank: number
          id: string
          mining_rate: number
          regional_rank: number
          total_mined: number
          user_id: string
        }[]
      }
      get_mining_boost_status: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_my_forest: {
        Args: Record<PropertyKey, never>
        Returns: {
          ecoin_awarded: number
          followup_due_at: string
          followup_submitted_at: string
          gps_lat: number
          gps_lng: number
          id: string
          photo_url: string
          planted_at: string
          status: string
        }[]
      }
      get_streak_status: {
        Args: { p_timezone?: string; p_user_id: string }
        Returns: Json
      }
      has_active_boost: { Args: { p_user_id: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      increment_balance: {
        Args: { p_amount: number; p_user_id: string }
        Returns: undefined
      }
      log_notification_event: {
        Args: { p_channel?: string; p_event_type: string; p_meta?: Json }
        Returns: undefined
      }
      ops_admin_correct_event: {
        Args: { p_correction: string; p_event_id: number }
        Returns: undefined
      }
      ops_can_attach: { Args: { _rid: string }; Returns: boolean }
      ops_can_read_all: { Args: { _uid: string }; Returns: boolean }
      ops_can_read_record: { Args: { _rid: string }; Returns: boolean }
      ops_can_review: { Args: { _uid: string }; Returns: boolean }
      ops_grant_role_by_email: {
        Args: {
          p_email: string
          p_role: Database["public"]["Enums"]["ops_role"]
        }
        Returns: string
      }
      ops_has_role: {
        Args: { _role: Database["public"]["Enums"]["ops_role"]; _uid: string }
        Returns: boolean
      }
      ops_is_staff_writer: { Args: { _uid: string }; Returns: boolean }
      ops_list_staff: {
        Args: Record<PropertyKey, never>
        Returns: {
          display_name: string
          email: string
          roles: string[]
          user_id: string
        }[]
      }
      ops_list_tree_plantings: {
        Args: { p_limit?: number }
        Returns: {
          display_name: string
          ecoin_awarded: number
          followup_due_at: string
          followup_photo_url: string
          followup_submitted_at: string
          gps_lat: number
          gps_lng: number
          id: string
          photo_url: string
          planted_at: string
          rejection_reason: string
          status: string
          user_id: string
        }[]
      }
      ops_log: {
        Args: {
          _action: string
          _after: Json
          _before: Json
          _entity: string
          _entity_id: string
          _reason: string
          _record: string
        }
        Returns: undefined
      }
      ops_my_roles: { Args: Record<PropertyKey, never>; Returns: string[] }
      ops_people_names: {
        Args: { p_ids: string[] }
        Returns: {
          display_name: string
          user_id: string
        }[]
      }
      ops_try_uuid: { Args: { _t: string }; Returns: string }
      partner_list_redemptions: {
        Args: { p_station_id: string }
        Returns: {
          country_code: string
          created_at: string
          ecoin_amount: number
          expires_at: string
          fuel_price_at_redemption: number
          id: string
          liters: number
          status: string
          verified_at: string
          voucher_code: string
        }[]
      }
      partner_verify_redemption: {
        Args: { p_station_id: string; p_voucher_code: string }
        Returns: Json
      }
      record_green_journey: {
        Args: {
          p_avg_speed_kmh: number
          p_distance_meters: number
          p_duration_seconds: number
          p_journey_id: string
          p_max_speed_kmh: number
          p_route_points: Json
          p_sustained_transit_seconds: number
          p_timezone?: string
        }
        Returns: Json
      }
      record_mining_day: {
        Args: { p_day_key: string; p_timezone?: string; p_user_id: string }
        Returns: Json
      }
      record_step_progress: {
        Args: {
          p_gps_displacement_meters: number
          p_steps: number
          p_timezone?: string
        }
        Returns: Json
      }
      recover_mining_streak: { Args: { p_user_id: string }; Returns: Json }
      set_phone_otp: {
        Args: {
          p_code: string
          p_expires_at: string
          p_phone: string
          p_user_id: string
        }
        Returns: undefined
      }
      streak_checkin: { Args: { p_timezone?: string }; Returns: Json }
      streak_checkin_simple: { Args: { p_timezone?: string }; Returns: Json }
      streak_recover: { Args: { p_timezone?: string }; Returns: Json }
      streak_recover_by_ad: { Args: { p_timezone?: string }; Returns: Json }
      streak_recover_by_ecoin: { Args: { p_timezone?: string }; Returns: Json }
      streak_status: { Args: { p_timezone?: string }; Returns: Json }
      streak_status_simple: { Args: { p_timezone?: string }; Returns: Json }
      streak_use_freeze: { Args: { p_timezone?: string }; Returns: Json }
      submit_planting: {
        Args: {
          p_gps_lat: number
          p_gps_lng: number
          p_photo_hash: string
          p_photo_url: string
        }
        Returns: Json
      }
      submit_planting_followup: {
        Args: {
          p_current_lat?: number
          p_current_lng?: number
          p_followup_photo_hash: string
          p_followup_photo_url: string
          p_max_distance_meters?: number
          p_planting_id: string
        }
        Returns: Json
      }
      support_checkin: { Args: Record<PropertyKey, never>; Returns: Json }
      support_project_and_boost: {
        Args: { p_ad_shown?: boolean; p_project_id: string }
        Returns: Json
      }
      support_status: { Args: Record<PropertyKey, never>; Returns: Json }
      try_lock_user_session: { Args: { p_user_id: string }; Returns: boolean }
      update_notification_preferences: {
        Args: {
          p_email_enabled?: boolean
          p_push_enabled?: boolean
          p_sms_enabled?: boolean
        }
        Returns: Json
      }
      verify_phone_otp: {
        Args: { p_code: string; p_phone: string; p_user_id: string }
        Returns: Json
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user" | "partner"
      ledger_type: "earn" | "boost" | "adjust" | "convert" | "revoke"
      ops_role: "administrator" | "reviewer" | "field_officer" | "analyst"
      session_status: "active" | "ended" | "expired"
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
      app_role: ["admin", "moderator", "user", "partner"],
      ledger_type: ["earn", "boost", "adjust", "convert", "revoke"],
      ops_role: ["administrator", "reviewer", "field_officer", "analyst"],
      session_status: ["active", "ended", "expired"],
    },
  },
} as const
