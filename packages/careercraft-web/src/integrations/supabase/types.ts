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
      activity_logs: {
        Row: {
          action: string
          city: string | null
          country: string | null
          country_code: string | null
          created_at: string | null
          details: Json | null
          entity_id: string | null
          entity_type: string | null
          id: string
          ip_address: string | null
          severity: string | null
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          city?: string | null
          country?: string | null
          country_code?: string | null
          created_at?: string | null
          details?: Json | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          ip_address?: string | null
          severity?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          city?: string | null
          country?: string | null
          country_code?: string | null
          created_at?: string | null
          details?: Json | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          ip_address?: string | null
          severity?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      admin_audit_log: {
        Row: {
          action: string
          actor_email: string | null
          actor_id: string | null
          created_at: string
          id: number
          new_values: Json | null
          old_values: Json | null
          row_key: Json
          table_name: string
        }
        Insert: {
          action: string
          actor_email?: string | null
          actor_id?: string | null
          created_at?: string
          id?: number
          new_values?: Json | null
          old_values?: Json | null
          row_key?: Json
          table_name: string
        }
        Update: {
          action?: string
          actor_email?: string | null
          actor_id?: string | null
          created_at?: string
          id?: number
          new_values?: Json | null
          old_values?: Json | null
          row_key?: Json
          table_name?: string
        }
        Relationships: []
      }
      admin_whitelist: {
        Row: {
          added_by: string | null
          created_at: string | null
          email: string
          id: string
        }
        Insert: {
          added_by?: string | null
          created_at?: string | null
          email: string
          id?: string
        }
        Update: {
          added_by?: string | null
          created_at?: string | null
          email?: string
          id?: string
        }
        Relationships: []
      }
      ai_recommendations: {
        Row: {
          ai_reasoning: string | null
          career_path_id: string | null
          completed_at: string | null
          confidence_score: number | null
          created_at: string
          description: string | null
          dismissed_at: string | null
          expires_at: string | null
          id: string
          level: string | null
          payload: Json | null
          priority: number | null
          recommendation_type: string
          resource_id: string | null
          skill_id: string | null
          status: string | null
          subject: string | null
          title: string
          user_id: string
        }
        Insert: {
          ai_reasoning?: string | null
          career_path_id?: string | null
          completed_at?: string | null
          confidence_score?: number | null
          created_at?: string
          description?: string | null
          dismissed_at?: string | null
          expires_at?: string | null
          id?: string
          level?: string | null
          payload?: Json | null
          priority?: number | null
          recommendation_type: string
          resource_id?: string | null
          skill_id?: string | null
          status?: string | null
          subject?: string | null
          title: string
          user_id: string
        }
        Update: {
          ai_reasoning?: string | null
          career_path_id?: string | null
          completed_at?: string | null
          confidence_score?: number | null
          created_at?: string
          description?: string | null
          dismissed_at?: string | null
          expires_at?: string | null
          id?: string
          level?: string | null
          payload?: Json | null
          priority?: number | null
          recommendation_type?: string
          resource_id?: string | null
          skill_id?: string | null
          status?: string | null
          subject?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_recommendations_career_path_id_fkey"
            columns: ["career_path_id"]
            isOneToOne: false
            referencedRelation: "career_paths"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_recommendations_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "learning_resources"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_recommendations_skill_id_fkey"
            columns: ["skill_id"]
            isOneToOne: false
            referencedRelation: "skill_tags"
            referencedColumns: ["id"]
          },
        ]
      }
      application_events: {
        Row: {
          application_id: string
          auto_applied: boolean
          confidence: number | null
          created_at: string
          event_type: string
          id: string
          occurred_at: string
          payload: Json
          source: string
          summary: string
          user_id: string
        }
        Insert: {
          application_id: string
          auto_applied?: boolean
          confidence?: number | null
          created_at?: string
          event_type: string
          id?: string
          occurred_at?: string
          payload?: Json
          source?: string
          summary: string
          user_id: string
        }
        Update: {
          application_id?: string
          auto_applied?: boolean
          confidence?: number | null
          created_at?: string
          event_type?: string
          id?: string
          occurred_at?: string
          payload?: Json
          source?: string
          summary?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "application_events_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "job_applications"
            referencedColumns: ["id"]
          },
        ]
      }
      ats_checks: {
        Row: {
          analysis: Json
          application_id: string | null
          created_at: string
          id: string
          job_description: string
          job_label: string | null
          overall_score: number
          resume_id: string | null
          resume_name: string | null
          resume_text: string
          user_id: string
        }
        Insert: {
          analysis: Json
          application_id?: string | null
          created_at?: string
          id?: string
          job_description: string
          job_label?: string | null
          overall_score: number
          resume_id?: string | null
          resume_name?: string | null
          resume_text: string
          user_id: string
        }
        Update: {
          analysis?: Json
          application_id?: string | null
          created_at?: string
          id?: string
          job_description?: string
          job_label?: string | null
          overall_score?: number
          resume_id?: string | null
          resume_name?: string | null
          resume_text?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ats_checks_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "job_applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ats_checks_resume_id_fkey"
            columns: ["resume_id"]
            isOneToOne: false
            referencedRelation: "resumes"
            referencedColumns: ["id"]
          },
        ]
      }
      blocked_ips: {
        Row: {
          created_at: string
          created_by: string | null
          created_by_email: string | null
          expires_at: string | null
          id: number
          network: unknown
          reason: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          created_by_email?: string | null
          expires_at?: string | null
          id?: number
          network: unknown
          reason?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          created_by_email?: string | null
          expires_at?: string | null
          id?: number
          network?: unknown
          reason?: string | null
        }
        Relationships: []
      }
      career_paths: {
        Row: {
          color: string | null
          created_at: string
          description: string | null
          icon: string | null
          id: string
          is_active: boolean | null
          name: string
          sort_order: number | null
        }
        Insert: {
          color?: string | null
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          sort_order?: number | null
        }
        Update: {
          color?: string | null
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          sort_order?: number | null
        }
        Relationships: []
      }
      chat_prompts: {
        Row: {
          created_at: string | null
          created_by: string | null
          focus_area: string
          id: string
          is_active: boolean | null
          is_default: boolean | null
          name: string
          system_prompt: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          focus_area: string
          id?: string
          is_active?: boolean | null
          is_default?: boolean | null
          name: string
          system_prompt: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          focus_area?: string
          id?: string
          is_active?: boolean | null
          is_default?: boolean | null
          name?: string
          system_prompt?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      chat_sessions: {
        Row: {
          context: Json | null
          created_at: string | null
          id: string
          messages: Json | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          context?: Json | null
          created_at?: string | null
          id?: string
          messages?: Json | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          context?: Json | null
          created_at?: string | null
          id?: string
          messages?: Json | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      contact_messages: {
        Row: {
          created_at: string
          email: string
          id: string
          kind: string
          message: string
          user_id: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          kind: string
          message: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          kind?: string
          message?: string
          user_id?: string
        }
        Relationships: []
      }
      cover_letters: {
        Row: {
          category: string | null
          content: string
          created_at: string
          id: string
          job_description: string | null
          notes: string | null
          resume_id: string | null
          tags: string[] | null
          title: string | null
          tone: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          category?: string | null
          content: string
          created_at?: string
          id?: string
          job_description?: string | null
          notes?: string | null
          resume_id?: string | null
          tags?: string[] | null
          title?: string | null
          tone?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string | null
          content?: string
          created_at?: string
          id?: string
          job_description?: string | null
          notes?: string | null
          resume_id?: string | null
          tags?: string[] | null
          title?: string | null
          tone?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cover_letters_resume_id_fkey"
            columns: ["resume_id"]
            isOneToOne: false
            referencedRelation: "resumes"
            referencedColumns: ["id"]
          },
        ]
      }
      edge_anonymous_rate_limits: {
        Row: {
          principal_hash: string
          request_count: number
          resource: string
          updated_at: string
          window_start: string
        }
        Insert: {
          principal_hash: string
          request_count?: number
          resource: string
          updated_at?: string
          window_start: string
        }
        Update: {
          principal_hash?: string
          request_count?: number
          resource?: string
          updated_at?: string
          window_start?: string
        }
        Relationships: []
      }
      edge_function_rate_limits: {
        Row: {
          request_count: number
          resource: string
          updated_at: string
          user_id: string
          window_start: string
        }
        Insert: {
          request_count?: number
          resource: string
          updated_at?: string
          user_id: string
          window_start: string
        }
        Update: {
          request_count?: number
          resource?: string
          updated_at?: string
          user_id?: string
          window_start?: string
        }
        Relationships: []
      }
      event_plans: {
        Row: {
          created_at: string
          event: Json
          event_date: string
          id: string
          people: Json
          status: string
          updated_at: string
          url: string
          user_id: string
        }
        Insert: {
          created_at?: string
          event: Json
          event_date: string
          id?: string
          people?: Json
          status?: string
          updated_at?: string
          url: string
          user_id: string
        }
        Update: {
          created_at?: string
          event?: Json
          event_date?: string
          id?: string
          people?: Json
          status?: string
          updated_at?: string
          url?: string
          user_id?: string
        }
        Relationships: []
      }
      interview_answers: {
        Row: {
          answer_text: string
          answered_at: string
          attempt: number
          best_answer: string | null
          clarity_score: number | null
          confidence_score: number | null
          correct_points: string[] | null
          depth_score: number | null
          evaluation: Json | null
          id: string
          improvement_tips: string[] | null
          missing_points: string[] | null
          overall_score: number | null
          question_id: string | null
          question_text: string
          question_type: string | null
          red_flags: string[] | null
          relevance_score: number | null
          session_id: string
          skill_tags_tested: string[] | null
          structure_score: number | null
          time_taken_seconds: number | null
          user_id: string
        }
        Insert: {
          answer_text: string
          answered_at?: string
          attempt?: number
          best_answer?: string | null
          clarity_score?: number | null
          confidence_score?: number | null
          correct_points?: string[] | null
          depth_score?: number | null
          evaluation?: Json | null
          id?: string
          improvement_tips?: string[] | null
          missing_points?: string[] | null
          overall_score?: number | null
          question_id?: string | null
          question_text: string
          question_type?: string | null
          red_flags?: string[] | null
          relevance_score?: number | null
          session_id: string
          skill_tags_tested?: string[] | null
          structure_score?: number | null
          time_taken_seconds?: number | null
          user_id: string
        }
        Update: {
          answer_text?: string
          answered_at?: string
          attempt?: number
          best_answer?: string | null
          clarity_score?: number | null
          confidence_score?: number | null
          correct_points?: string[] | null
          depth_score?: number | null
          evaluation?: Json | null
          id?: string
          improvement_tips?: string[] | null
          missing_points?: string[] | null
          overall_score?: number | null
          question_id?: string | null
          question_text?: string
          question_type?: string | null
          red_flags?: string[] | null
          relevance_score?: number | null
          session_id?: string
          skill_tags_tested?: string[] | null
          structure_score?: number | null
          time_taken_seconds?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "interview_answers_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "interview_questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "interview_answers_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "interview_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      interview_questions: {
        Row: {
          avg_score: number | null
          career_path_id: string | null
          created_at: string
          difficulty: string
          expected_topics: string[] | null
          id: string
          ideal_answer_points: string[] | null
          is_ai_generated: boolean | null
          question_text: string
          question_type: string
          role_id: string | null
          skill_tags: string[] | null
          time_limit_seconds: number | null
          usage_count: number | null
        }
        Insert: {
          avg_score?: number | null
          career_path_id?: string | null
          created_at?: string
          difficulty?: string
          expected_topics?: string[] | null
          id?: string
          ideal_answer_points?: string[] | null
          is_ai_generated?: boolean | null
          question_text: string
          question_type: string
          role_id?: string | null
          skill_tags?: string[] | null
          time_limit_seconds?: number | null
          usage_count?: number | null
        }
        Update: {
          avg_score?: number | null
          career_path_id?: string | null
          created_at?: string
          difficulty?: string
          expected_topics?: string[] | null
          id?: string
          ideal_answer_points?: string[] | null
          is_ai_generated?: boolean | null
          question_text?: string
          question_type?: string
          role_id?: string | null
          skill_tags?: string[] | null
          time_limit_seconds?: number | null
          usage_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "interview_questions_career_path_id_fkey"
            columns: ["career_path_id"]
            isOneToOne: false
            referencedRelation: "career_paths"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "interview_questions_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "interview_roles"
            referencedColumns: ["id"]
          },
        ]
      }
      interview_roles: {
        Row: {
          career_path_id: string | null
          common_titles: string[] | null
          created_at: string
          description: string | null
          id: string
          is_active: boolean | null
          name: string
          seniority_levels: string[] | null
        }
        Insert: {
          career_path_id?: string | null
          common_titles?: string[] | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          seniority_levels?: string[] | null
        }
        Update: {
          career_path_id?: string | null
          common_titles?: string[] | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          seniority_levels?: string[] | null
        }
        Relationships: [
          {
            foreignKeyName: "interview_roles_career_path_id_fkey"
            columns: ["career_path_id"]
            isOneToOne: false
            referencedRelation: "career_paths"
            referencedColumns: ["id"]
          },
        ]
      }
      interview_sessions: {
        Row: {
          ai_insights: Json | null
          answers: Json | null
          avg_score: number | null
          career_path_id: string | null
          completed_at: string | null
          created_at: string
          duration_seconds: number | null
          field: string
          final_evaluation: Json | null
          framework: string | null
          id: string
          job_application_id: string | null
          job_description: string | null
          question_count: number | null
          questions: Json | null
          role_id: string | null
          round_type: string | null
          scores: Json | null
          seniority: string | null
          skill_breakdown: Json | null
          status: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          ai_insights?: Json | null
          answers?: Json | null
          avg_score?: number | null
          career_path_id?: string | null
          completed_at?: string | null
          created_at?: string
          duration_seconds?: number | null
          field: string
          final_evaluation?: Json | null
          framework?: string | null
          id?: string
          job_application_id?: string | null
          job_description?: string | null
          question_count?: number | null
          questions?: Json | null
          role_id?: string | null
          round_type?: string | null
          scores?: Json | null
          seniority?: string | null
          skill_breakdown?: Json | null
          status?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          ai_insights?: Json | null
          answers?: Json | null
          avg_score?: number | null
          career_path_id?: string | null
          completed_at?: string | null
          created_at?: string
          duration_seconds?: number | null
          field?: string
          final_evaluation?: Json | null
          framework?: string | null
          id?: string
          job_application_id?: string | null
          job_description?: string | null
          question_count?: number | null
          questions?: Json | null
          role_id?: string | null
          round_type?: string | null
          scores?: Json | null
          seniority?: string | null
          skill_breakdown?: Json | null
          status?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "interview_sessions_career_path_id_fkey"
            columns: ["career_path_id"]
            isOneToOne: false
            referencedRelation: "career_paths"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "interview_sessions_job_application_id_fkey"
            columns: ["job_application_id"]
            isOneToOne: false
            referencedRelation: "job_applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "interview_sessions_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "interview_roles"
            referencedColumns: ["id"]
          },
        ]
      }
      interview_stories: {
        Row: {
          best_answer: string
          best_score: number | null
          competency: string
          created_at: string
          id: string
          last_practised_at: string
          source_session_id: string | null
          star: Json | null
          times_practised: number
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          best_answer: string
          best_score?: number | null
          competency: string
          created_at?: string
          id?: string
          last_practised_at?: string
          source_session_id?: string | null
          star?: Json | null
          times_practised?: number
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          best_answer?: string
          best_score?: number | null
          competency?: string
          created_at?: string
          id?: string
          last_practised_at?: string
          source_session_id?: string | null
          star?: Json | null
          times_practised?: number
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "interview_stories_source_session_id_fkey"
            columns: ["source_session_id"]
            isOneToOne: false
            referencedRelation: "interview_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      job_applications: {
        Row: {
          applied_date: string
          company: string
          cover_letter_id: string | null
          created_at: string
          fit_score_latest: number | null
          id: string
          interview_date: string | null
          job_description: string | null
          job_title: string
          job_type: string | null
          job_url: string | null
          last_status_change_at: string
          location: string | null
          notes: string | null
          reminder_date: string | null
          resume_id: string | null
          salary_range: string | null
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          applied_date?: string
          company: string
          cover_letter_id?: string | null
          created_at?: string
          fit_score_latest?: number | null
          id?: string
          interview_date?: string | null
          job_description?: string | null
          job_title: string
          job_type?: string | null
          job_url?: string | null
          last_status_change_at?: string
          location?: string | null
          notes?: string | null
          reminder_date?: string | null
          resume_id?: string | null
          salary_range?: string | null
          status: string
          updated_at?: string
          user_id: string
        }
        Update: {
          applied_date?: string
          company?: string
          cover_letter_id?: string | null
          created_at?: string
          fit_score_latest?: number | null
          id?: string
          interview_date?: string | null
          job_description?: string | null
          job_title?: string
          job_type?: string | null
          job_url?: string | null
          last_status_change_at?: string
          location?: string | null
          notes?: string | null
          reminder_date?: string | null
          resume_id?: string | null
          salary_range?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_applications_cover_letter_id_fkey"
            columns: ["cover_letter_id"]
            isOneToOne: false
            referencedRelation: "cover_letters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_applications_resume_id_fkey"
            columns: ["resume_id"]
            isOneToOne: false
            referencedRelation: "resumes"
            referencedColumns: ["id"]
          },
        ]
      }
      job_automation_settings: {
        Row: {
          auto_apply_non_destructive: boolean
          confidence_threshold: number
          created_at: string
          email_sync_enabled: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          auto_apply_non_destructive?: boolean
          confidence_threshold?: number
          created_at?: string
          email_sync_enabled?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          auto_apply_non_destructive?: boolean
          confidence_threshold?: number
          created_at?: string
          email_sync_enabled?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      job_fit_scores: {
        Row: {
          application_id: string | null
          created_at: string
          gaps: Json
          id: string
          model: string | null
          next_actions: Json
          raw_output: Json
          resume_id: string | null
          score: number
          scoring_version: string
          strengths: Json
          suggested_bullet_rewrites: Json
          user_id: string
        }
        Insert: {
          application_id?: string | null
          created_at?: string
          gaps?: Json
          id?: string
          model?: string | null
          next_actions?: Json
          raw_output?: Json
          resume_id?: string | null
          score: number
          scoring_version?: string
          strengths?: Json
          suggested_bullet_rewrites?: Json
          user_id: string
        }
        Update: {
          application_id?: string | null
          created_at?: string
          gaps?: Json
          id?: string
          model?: string | null
          next_actions?: Json
          raw_output?: Json
          resume_id?: string | null
          score?: number
          scoring_version?: string
          strengths?: Json
          suggested_bullet_rewrites?: Json
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_fit_scores_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "job_applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_fit_scores_resume_id_fkey"
            columns: ["resume_id"]
            isOneToOne: false
            referencedRelation: "resumes"
            referencedColumns: ["id"]
          },
        ]
      }
      job_tracker_telemetry: {
        Row: {
          created_at: string
          duration_ms: number | null
          id: string
          metadata: Json
          metric_type: string
          status: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          duration_ms?: number | null
          id?: string
          metadata?: Json
          metric_type: string
          status?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          duration_ms?: number | null
          id?: string
          metadata?: Json
          metric_type?: string
          status?: string
          user_id?: string | null
        }
        Relationships: []
      }
      learning_resources: {
        Row: {
          career_paths: string[] | null
          created_at: string
          description: string | null
          difficulty: string | null
          duration_minutes: number | null
          id: string
          is_active: boolean | null
          is_free: boolean | null
          provider: string | null
          rating: number | null
          resource_type: string
          skill_tags: string[] | null
          thumbnail_url: string | null
          times_completed: number | null
          times_recommended: number | null
          title: string
          url: string | null
        }
        Insert: {
          career_paths?: string[] | null
          created_at?: string
          description?: string | null
          difficulty?: string | null
          duration_minutes?: number | null
          id?: string
          is_active?: boolean | null
          is_free?: boolean | null
          provider?: string | null
          rating?: number | null
          resource_type: string
          skill_tags?: string[] | null
          thumbnail_url?: string | null
          times_completed?: number | null
          times_recommended?: number | null
          title: string
          url?: string | null
        }
        Update: {
          career_paths?: string[] | null
          created_at?: string
          description?: string | null
          difficulty?: string | null
          duration_minutes?: number | null
          id?: string
          is_active?: boolean | null
          is_free?: boolean | null
          provider?: string | null
          rating?: number | null
          resource_type?: string
          skill_tags?: string[] | null
          thumbnail_url?: string | null
          times_completed?: number | null
          times_recommended?: number | null
          title?: string
          url?: string | null
        }
        Relationships: []
      }
      login_attempts: {
        Row: {
          city: string | null
          country: string | null
          country_code: string | null
          created_at: string | null
          email: string
          id: string
          ip_address: string | null
          latitude: number | null
          longitude: number | null
          region: string | null
          success: boolean
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          city?: string | null
          country?: string | null
          country_code?: string | null
          created_at?: string | null
          email: string
          id?: string
          ip_address?: string | null
          latitude?: number | null
          longitude?: number | null
          region?: string | null
          success: boolean
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          city?: string | null
          country?: string | null
          country_code?: string | null
          created_at?: string | null
          email?: string
          id?: string
          ip_address?: string | null
          latitude?: number | null
          longitude?: number | null
          region?: string | null
          success?: boolean
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      market_snapshots: {
        Row: {
          fetched_at: string
          payload: Json
          query_key: string
        }
        Insert: {
          fetched_at?: string
          payload: Json
          query_key: string
        }
        Update: {
          fetched_at?: string
          payload?: Json
          query_key?: string
        }
        Relationships: []
      }
      milestones: {
        Row: {
          category: string
          created_at: string
          description: string | null
          icon: string | null
          id: string
          is_active: boolean | null
          name: string
          points: number | null
          requirement_type: string
          requirement_value: number
        }
        Insert: {
          category: string
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          points?: number | null
          requirement_type: string
          requirement_value: number
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          points?: number | null
          requirement_type?: string
          requirement_value?: number
        }
        Relationships: []
      }
      model_prices: {
        Row: {
          created_at: string
          input_usd_per_mtok: number
          label: string
          notes: string | null
          output_usd_per_mtok: number
          pattern: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          input_usd_per_mtok: number
          label: string
          notes?: string | null
          output_usd_per_mtok: number
          pattern: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          input_usd_per_mtok?: number
          label?: string
          notes?: string | null
          output_usd_per_mtok?: number
          pattern?: string
          updated_at?: string
        }
        Relationships: []
      }
      news_articles: {
        Row: {
          category: string | null
          description: string | null
          external_id: string
          fetched_at: string | null
          id: string
          image_url: string | null
          keywords: string[] | null
          published_at: string
          read_time: string | null
          source: string | null
          title: string
          url: string
        }
        Insert: {
          category?: string | null
          description?: string | null
          external_id: string
          fetched_at?: string | null
          id?: string
          image_url?: string | null
          keywords?: string[] | null
          published_at: string
          read_time?: string | null
          source?: string | null
          title: string
          url: string
        }
        Update: {
          category?: string | null
          description?: string | null
          external_id?: string
          fetched_at?: string | null
          id?: string
          image_url?: string | null
          keywords?: string[] | null
          published_at?: string
          read_time?: string | null
          source?: string | null
          title?: string
          url?: string
        }
        Relationships: []
      }
      onboarding_runs: {
        Row: {
          ai_analysis: Json | null
          completed_at: string | null
          created_at: string
          error_message: string | null
          id: string
          input_tokens: number | null
          mode: string
          model: string | null
          output_tokens: number | null
          raw_text: string | null
          resume_path: string | null
          status: string
          user_id: string
        }
        Insert: {
          ai_analysis?: Json | null
          completed_at?: string | null
          created_at?: string
          error_message?: string | null
          id?: string
          input_tokens?: number | null
          mode: string
          model?: string | null
          output_tokens?: number | null
          raw_text?: string | null
          resume_path?: string | null
          status?: string
          user_id: string
        }
        Update: {
          ai_analysis?: Json | null
          completed_at?: string | null
          created_at?: string
          error_message?: string | null
          id?: string
          input_tokens?: number | null
          mode?: string
          model?: string | null
          output_tokens?: number | null
          raw_text?: string | null
          resume_path?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "onboarding_runs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      plan_limits: {
        Row: {
          created_at: string
          hourly_limit: number | null
          is_enabled: boolean
          label: string
          max_model_tier: string | null
          max_tokens_per_call: number | null
          monthly_limit: number | null
          plan_key: string
          resource: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          hourly_limit?: number | null
          is_enabled?: boolean
          label: string
          max_model_tier?: string | null
          max_tokens_per_call?: number | null
          monthly_limit?: number | null
          plan_key: string
          resource: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          hourly_limit?: number | null
          is_enabled?: boolean
          label?: string
          max_model_tier?: string | null
          max_tokens_per_call?: number | null
          monthly_limit?: number | null
          plan_key?: string
          resource?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "plan_limits_plan_key_fkey"
            columns: ["plan_key"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["key"]
          },
        ]
      }
      plan_upgrade_requests: {
        Row: {
          created_at: string
          from_plan_key: string | null
          id: string
          note: string | null
          reason: string | null
          resource: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          from_plan_key?: string | null
          id?: string
          note?: string | null
          reason?: string | null
          resource?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          from_plan_key?: string | null
          id?: string
          note?: string | null
          reason?: string | null
          resource?: string | null
          user_id?: string
        }
        Relationships: []
      }
      plans: {
        Row: {
          created_at: string
          currency: string
          daily_token_ceiling: number | null
          description: string | null
          external_price_id: string | null
          is_active: boolean
          is_default: boolean
          key: string
          marketing_features: Json
          marketing_limitations: Json
          max_model_tier: string
          max_tokens_per_call: number
          name: string
          price_cents_monthly: number
          price_cents_yearly: number
          sort_order: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          currency?: string
          daily_token_ceiling?: number | null
          description?: string | null
          external_price_id?: string | null
          is_active?: boolean
          is_default?: boolean
          key: string
          marketing_features?: Json
          marketing_limitations?: Json
          max_model_tier?: string
          max_tokens_per_call?: number
          name: string
          price_cents_monthly?: number
          price_cents_yearly?: number
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          currency?: string
          daily_token_ceiling?: number | null
          description?: string | null
          external_price_id?: string | null
          is_active?: boolean
          is_default?: boolean
          key?: string
          marketing_features?: Json
          marketing_limitations?: Json
          max_model_tier?: string
          max_tokens_per_call?: number
          name?: string
          price_cents_monthly?: number
          price_cents_yearly?: number
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          ai_persona: Json | null
          avatar_url: string | null
          bio: string | null
          career_level: string | null
          created_at: string
          current_company: string | null
          current_job_title: string | null
          cv_standards: Json | null
          desired_salary_currency: string | null
          desired_salary_max: number | null
          desired_salary_min: number | null
          employment_status: string | null
          full_name: string | null
          headline: string | null
          id: string
          industry: string | null
          job_change_timeline: string | null
          location_city: string | null
          location_country: string | null
          onboarding_completed_at: string | null
          onboarding_source: string | null
          onboarding_started_at: string | null
          phone: string | null
          preferred_locations: string[] | null
          profile_completed_at: string | null
          search_terms: string[] | null
          target_companies: string[] | null
          target_job_titles: string[] | null
          timezone: string | null
          updated_at: string
          work_arrangement: string[] | null
          years_of_experience: string | null
        }
        Insert: {
          ai_persona?: Json | null
          avatar_url?: string | null
          bio?: string | null
          career_level?: string | null
          created_at?: string
          current_company?: string | null
          current_job_title?: string | null
          cv_standards?: Json | null
          desired_salary_currency?: string | null
          desired_salary_max?: number | null
          desired_salary_min?: number | null
          employment_status?: string | null
          full_name?: string | null
          headline?: string | null
          id: string
          industry?: string | null
          job_change_timeline?: string | null
          location_city?: string | null
          location_country?: string | null
          onboarding_completed_at?: string | null
          onboarding_source?: string | null
          onboarding_started_at?: string | null
          phone?: string | null
          preferred_locations?: string[] | null
          profile_completed_at?: string | null
          search_terms?: string[] | null
          target_companies?: string[] | null
          target_job_titles?: string[] | null
          timezone?: string | null
          updated_at?: string
          work_arrangement?: string[] | null
          years_of_experience?: string | null
        }
        Update: {
          ai_persona?: Json | null
          avatar_url?: string | null
          bio?: string | null
          career_level?: string | null
          created_at?: string
          current_company?: string | null
          current_job_title?: string | null
          cv_standards?: Json | null
          desired_salary_currency?: string | null
          desired_salary_max?: number | null
          desired_salary_min?: number | null
          employment_status?: string | null
          full_name?: string | null
          headline?: string | null
          id?: string
          industry?: string | null
          job_change_timeline?: string | null
          location_city?: string | null
          location_country?: string | null
          onboarding_completed_at?: string | null
          onboarding_source?: string | null
          onboarding_started_at?: string | null
          phone?: string | null
          preferred_locations?: string[] | null
          profile_completed_at?: string | null
          search_terms?: string[] | null
          target_companies?: string[] | null
          target_job_titles?: string[] | null
          timezone?: string | null
          updated_at?: string
          work_arrangement?: string[] | null
          years_of_experience?: string | null
        }
        Relationships: []
      }
      rag_feedback: {
        Row: {
          comment: string | null
          created_at: string | null
          feedback_type: string | null
          id: string
          query: string
          rating: number | null
          response: string
          session_id: string | null
          sources: Json | null
          user_id: string | null
        }
        Insert: {
          comment?: string | null
          created_at?: string | null
          feedback_type?: string | null
          id?: string
          query: string
          rating?: number | null
          response: string
          session_id?: string | null
          sources?: Json | null
          user_id?: string | null
        }
        Update: {
          comment?: string | null
          created_at?: string | null
          feedback_type?: string | null
          id?: string
          query?: string
          rating?: number | null
          response?: string
          session_id?: string | null
          sources?: Json | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "rag_feedback_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "chat_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      resumes: {
        Row: {
          ats_score: number | null
          category: string | null
          content: string
          created_at: string
          file_type: string | null
          id: string
          job_application_id: string | null
          last_analyzed_at: string | null
          last_job_description: string | null
          name: string
          notes: string | null
          original_filename: string | null
          tags: string[] | null
          template_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          ats_score?: number | null
          category?: string | null
          content: string
          created_at?: string
          file_type?: string | null
          id?: string
          job_application_id?: string | null
          last_analyzed_at?: string | null
          last_job_description?: string | null
          name: string
          notes?: string | null
          original_filename?: string | null
          tags?: string[] | null
          template_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          ats_score?: number | null
          category?: string | null
          content?: string
          created_at?: string
          file_type?: string | null
          id?: string
          job_application_id?: string | null
          last_analyzed_at?: string | null
          last_job_description?: string | null
          name?: string
          notes?: string | null
          original_filename?: string | null
          tags?: string[] | null
          template_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "resumes_job_application_id_fkey"
            columns: ["job_application_id"]
            isOneToOne: false
            referencedRelation: "job_applications"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_news: {
        Row: {
          category: string | null
          created_at: string
          description: string | null
          id: string
          published_at: string | null
          source: string | null
          title: string
          url: string | null
          user_id: string
        }
        Insert: {
          category?: string | null
          created_at?: string
          description?: string | null
          id?: string
          published_at?: string | null
          source?: string | null
          title: string
          url?: string | null
          user_id: string
        }
        Update: {
          category?: string | null
          created_at?: string
          description?: string | null
          id?: string
          published_at?: string | null
          source?: string | null
          title?: string
          url?: string | null
          user_id?: string
        }
        Relationships: []
      }
      score_history: {
        Row: {
          behavioral_score: number | null
          career_path_id: string | null
          communication_score: number | null
          id: string
          overall_score: number
          problem_solving_score: number | null
          question_count: number | null
          recorded_at: string
          role_id: string | null
          seniority: string | null
          session_duration_seconds: number | null
          session_id: string | null
          technical_score: number | null
          user_id: string
        }
        Insert: {
          behavioral_score?: number | null
          career_path_id?: string | null
          communication_score?: number | null
          id?: string
          overall_score: number
          problem_solving_score?: number | null
          question_count?: number | null
          recorded_at?: string
          role_id?: string | null
          seniority?: string | null
          session_duration_seconds?: number | null
          session_id?: string | null
          technical_score?: number | null
          user_id: string
        }
        Update: {
          behavioral_score?: number | null
          career_path_id?: string | null
          communication_score?: number | null
          id?: string
          overall_score?: number
          problem_solving_score?: number | null
          question_count?: number | null
          recorded_at?: string
          role_id?: string | null
          seniority?: string | null
          session_duration_seconds?: number | null
          session_id?: string | null
          technical_score?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "score_history_career_path_id_fkey"
            columns: ["career_path_id"]
            isOneToOne: false
            referencedRelation: "career_paths"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "score_history_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "interview_roles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "score_history_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "interview_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      skill_tags: {
        Row: {
          career_paths: string[] | null
          category: string
          created_at: string
          description: string | null
          difficulty_weight: number | null
          id: string
          name: string
        }
        Insert: {
          career_paths?: string[] | null
          category: string
          created_at?: string
          description?: string | null
          difficulty_weight?: number | null
          id?: string
          name: string
        }
        Update: {
          career_paths?: string[] | null
          category?: string
          created_at?: string
          description?: string | null
          difficulty_weight?: number | null
          id?: string
          name?: string
        }
        Relationships: []
      }
      study_drills: {
        Row: {
          answer: string | null
          completed_at: string | null
          created_at: string
          drill: Json
          field: string | null
          id: string
          result: Json | null
          score: number | null
          scored_by: string | null
          skill: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          answer?: string | null
          completed_at?: string | null
          created_at?: string
          drill: Json
          field?: string | null
          id?: string
          result?: Json | null
          score?: number | null
          scored_by?: string | null
          skill: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          answer?: string | null
          completed_at?: string | null
          created_at?: string
          drill?: Json
          field?: string | null
          id?: string
          result?: Json | null
          score?: number | null
          scored_by?: string | null
          skill?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      suspicious_activities: {
        Row: {
          activity_type: string
          created_at: string | null
          description: string | null
          id: string
          resolved: boolean | null
          resolved_at: string | null
          resolved_by: string | null
          severity: string | null
          user_id: string | null
        }
        Insert: {
          activity_type: string
          created_at?: string | null
          description?: string | null
          id?: string
          resolved?: boolean | null
          resolved_at?: string | null
          resolved_by?: string | null
          severity?: string | null
          user_id?: string | null
        }
        Update: {
          activity_type?: string
          created_at?: string | null
          description?: string | null
          id?: string
          resolved?: boolean | null
          resolved_at?: string | null
          resolved_by?: string | null
          severity?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      token_usage_ledger: {
        Row: {
          attempt: number
          completion_tokens: number
          created_at: string
          duration_ms: number | null
          error_code: string | null
          id: number
          metadata: Json
          model: string | null
          model_tier: string | null
          plan_key: string | null
          prompt_tokens: number
          provider: string
          request_id: string | null
          resource: string
          task: string | null
          total_tokens: number
          user_id: string | null
        }
        Insert: {
          attempt?: number
          completion_tokens?: number
          created_at?: string
          duration_ms?: number | null
          error_code?: string | null
          id?: number
          metadata?: Json
          model?: string | null
          model_tier?: string | null
          plan_key?: string | null
          prompt_tokens?: number
          provider?: string
          request_id?: string | null
          resource: string
          task?: string | null
          total_tokens?: number
          user_id?: string | null
        }
        Update: {
          attempt?: number
          completion_tokens?: number
          created_at?: string
          duration_ms?: number | null
          error_code?: string | null
          id?: number
          metadata?: Json
          model?: string | null
          model_tier?: string | null
          plan_key?: string | null
          prompt_tokens?: number
          provider?: string
          request_id?: string | null
          resource?: string
          task?: string | null
          total_tokens?: number
          user_id?: string | null
        }
        Relationships: []
      }
      user_certifications: {
        Row: {
          created_at: string | null
          credential_id: string | null
          credential_url: string | null
          expiry_date: string | null
          id: string
          issue_date: string | null
          issuer: string | null
          name: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          credential_id?: string | null
          credential_url?: string | null
          expiry_date?: string | null
          id?: string
          issue_date?: string | null
          issuer?: string | null
          name: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          credential_id?: string | null
          credential_url?: string | null
          expiry_date?: string | null
          id?: string
          issue_date?: string | null
          issuer?: string | null
          name?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_certifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_ip_log: {
        Row: {
          country: string | null
          first_seen: string
          hits: number
          ip: unknown
          last_seen: string
          source: string
          user_agent: string | null
          user_id: string
        }
        Insert: {
          country?: string | null
          first_seen?: string
          hits?: number
          ip: unknown
          last_seen?: string
          source?: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          country?: string | null
          first_seen?: string
          hits?: number
          ip?: unknown
          last_seen?: string
          source?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_limit_overrides: {
        Row: {
          created_at: string
          expires_at: string | null
          granted_by: string | null
          hourly_limit: number | null
          is_enabled: boolean | null
          monthly_limit: number | null
          reason: string | null
          resource: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          expires_at?: string | null
          granted_by?: string | null
          hourly_limit?: number | null
          is_enabled?: boolean | null
          monthly_limit?: number | null
          reason?: string | null
          resource: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string | null
          granted_by?: string | null
          hourly_limit?: number | null
          is_enabled?: boolean | null
          monthly_limit?: number | null
          reason?: string | null
          resource?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_milestones: {
        Row: {
          achieved_at: string
          id: string
          milestone_id: string | null
          user_id: string
        }
        Insert: {
          achieved_at?: string
          id?: string
          milestone_id?: string | null
          user_id: string
        }
        Update: {
          achieved_at?: string
          id?: string
          milestone_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_milestones_milestone_id_fkey"
            columns: ["milestone_id"]
            isOneToOne: false
            referencedRelation: "milestones"
            referencedColumns: ["id"]
          },
        ]
      }
      user_patterns: {
        Row: {
          avg_answer_length: number | null
          avg_session_duration_seconds: number | null
          clarity_trend: string | null
          current_streak_days: number | null
          id: string
          improvement_rate_weekly: number | null
          last_practice_date: string | null
          longest_streak_days: number | null
          overall_trend: string | null
          preferred_practice_time: string | null
          sessions_per_week: number | null
          strongest_question_type: string | null
          strongest_skills: string[] | null
          total_practice_time_seconds: number | null
          total_questions_answered: number | null
          total_sessions: number | null
          updated_at: string
          user_id: string
          uses_star_method_percent: number | null
          weakest_question_type: string | null
          weakest_skills: string[] | null
        }
        Insert: {
          avg_answer_length?: number | null
          avg_session_duration_seconds?: number | null
          clarity_trend?: string | null
          current_streak_days?: number | null
          id?: string
          improvement_rate_weekly?: number | null
          last_practice_date?: string | null
          longest_streak_days?: number | null
          overall_trend?: string | null
          preferred_practice_time?: string | null
          sessions_per_week?: number | null
          strongest_question_type?: string | null
          strongest_skills?: string[] | null
          total_practice_time_seconds?: number | null
          total_questions_answered?: number | null
          total_sessions?: number | null
          updated_at?: string
          user_id: string
          uses_star_method_percent?: number | null
          weakest_question_type?: string | null
          weakest_skills?: string[] | null
        }
        Update: {
          avg_answer_length?: number | null
          avg_session_duration_seconds?: number | null
          clarity_trend?: string | null
          current_streak_days?: number | null
          id?: string
          improvement_rate_weekly?: number | null
          last_practice_date?: string | null
          longest_streak_days?: number | null
          overall_trend?: string | null
          preferred_practice_time?: string | null
          sessions_per_week?: number | null
          strongest_question_type?: string | null
          strongest_skills?: string[] | null
          total_practice_time_seconds?: number | null
          total_questions_answered?: number | null
          total_sessions?: number | null
          updated_at?: string
          user_id?: string
          uses_star_method_percent?: number | null
          weakest_question_type?: string | null
          weakest_skills?: string[] | null
        }
        Relationships: []
      }
      user_preferences: {
        Row: {
          alert_types: string[] | null
          created_at: string
          display_settings: Json | null
          id: string
          interview_preferences: Json | null
          interview_types: string[] | null
          job_preferences: Json | null
          job_role_type: string | null
          news_preferences: Json | null
          notification_settings: Json | null
          privacy_settings: Json | null
          updated_at: string
          user_id: string
        }
        Insert: {
          alert_types?: string[] | null
          created_at?: string
          display_settings?: Json | null
          id?: string
          interview_preferences?: Json | null
          interview_types?: string[] | null
          job_preferences?: Json | null
          job_role_type?: string | null
          news_preferences?: Json | null
          notification_settings?: Json | null
          privacy_settings?: Json | null
          updated_at?: string
          user_id: string
        }
        Update: {
          alert_types?: string[] | null
          created_at?: string
          display_settings?: Json | null
          id?: string
          interview_preferences?: Json | null
          interview_types?: string[] | null
          job_preferences?: Json | null
          job_role_type?: string | null
          news_preferences?: Json | null
          notification_settings?: Json | null
          privacy_settings?: Json | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_resources: {
        Row: {
          completed_at: string | null
          created_at: string
          id: string
          notes: string | null
          progress_percent: number | null
          provider: string | null
          resource_id: string | null
          skill: string | null
          started_at: string | null
          status: string | null
          title: string | null
          url: string | null
          user_id: string
          user_rating: number | null
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          progress_percent?: number | null
          provider?: string | null
          resource_id?: string | null
          skill?: string | null
          started_at?: string | null
          status?: string | null
          title?: string | null
          url?: string | null
          user_id: string
          user_rating?: number | null
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          progress_percent?: number | null
          provider?: string | null
          resource_id?: string | null
          skill?: string | null
          started_at?: string | null
          status?: string | null
          title?: string | null
          url?: string | null
          user_id?: string
          user_rating?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "user_resources_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "learning_resources"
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
      user_sessions: {
        Row: {
          city: string | null
          country: string | null
          country_code: string | null
          created_at: string | null
          id: string
          ip_address: string | null
          is_active: boolean | null
          last_activity: string | null
          latitude: number | null
          longitude: number | null
          region: string | null
          session_token: string
          user_agent: string | null
          user_id: string
        }
        Insert: {
          city?: string | null
          country?: string | null
          country_code?: string | null
          created_at?: string | null
          id?: string
          ip_address?: string | null
          is_active?: boolean | null
          last_activity?: string | null
          latitude?: number | null
          longitude?: number | null
          region?: string | null
          session_token: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          city?: string | null
          country?: string | null
          country_code?: string | null
          created_at?: string | null
          id?: string
          ip_address?: string | null
          is_active?: boolean | null
          last_activity?: string | null
          latitude?: number | null
          longitude?: number | null
          region?: string | null
          session_token?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_skills: {
        Row: {
          category: string | null
          created_at: string
          id: string
          is_primary: boolean | null
          last_tested_at: string | null
          proficiency: string | null
          proficiency_level: number | null
          skill_id: string | null
          times_correct: number | null
          times_tested: number | null
          trend: string | null
          updated_at: string
          user_id: string
          years_experience: number | null
        }
        Insert: {
          category?: string | null
          created_at?: string
          id?: string
          is_primary?: boolean | null
          last_tested_at?: string | null
          proficiency?: string | null
          proficiency_level?: number | null
          skill_id?: string | null
          times_correct?: number | null
          times_tested?: number | null
          trend?: string | null
          updated_at?: string
          user_id: string
          years_experience?: number | null
        }
        Update: {
          category?: string | null
          created_at?: string
          id?: string
          is_primary?: boolean | null
          last_tested_at?: string | null
          proficiency?: string | null
          proficiency_level?: number | null
          skill_id?: string | null
          times_correct?: number | null
          times_tested?: number | null
          trend?: string | null
          updated_at?: string
          user_id?: string
          years_experience?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "user_skills_skill_id_fkey"
            columns: ["skill_id"]
            isOneToOne: false
            referencedRelation: "skill_tags"
            referencedColumns: ["id"]
          },
        ]
      }
      user_subscription_events: {
        Row: {
          actor_id: string | null
          created_at: string
          from_plan_key: string | null
          from_status: string | null
          id: string
          note: string | null
          payload: Json | null
          provider_event_id: string | null
          source: string
          to_plan_key: string
          to_status: string
          user_id: string
        }
        Insert: {
          actor_id?: string | null
          created_at?: string
          from_plan_key?: string | null
          from_status?: string | null
          id?: string
          note?: string | null
          payload?: Json | null
          provider_event_id?: string | null
          source: string
          to_plan_key: string
          to_status: string
          user_id: string
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          from_plan_key?: string | null
          from_status?: string | null
          id?: string
          note?: string | null
          payload?: Json | null
          provider_event_id?: string | null
          source?: string
          to_plan_key?: string
          to_status?: string
          user_id?: string
        }
        Relationships: []
      }
      user_subscriptions: {
        Row: {
          cancel_at_period_end: boolean
          created_at: string
          current_period_end: string | null
          current_period_start: string | null
          daily_token_ceiling_override: number | null
          grant_note: string | null
          granted_by: string | null
          last_provider_event_id: string | null
          metadata: Json
          plan_key: string
          provider: string | null
          provider_customer_id: string | null
          provider_price_id: string | null
          provider_status: string | null
          provider_subscription_id: string | null
          source: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          cancel_at_period_end?: boolean
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          daily_token_ceiling_override?: number | null
          grant_note?: string | null
          granted_by?: string | null
          last_provider_event_id?: string | null
          metadata?: Json
          plan_key: string
          provider?: string | null
          provider_customer_id?: string | null
          provider_price_id?: string | null
          provider_status?: string | null
          provider_subscription_id?: string | null
          source?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          cancel_at_period_end?: boolean
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          daily_token_ceiling_override?: number | null
          grant_note?: string | null
          granted_by?: string | null
          last_provider_event_id?: string | null
          metadata?: Json
          plan_key?: string
          provider?: string | null
          provider_customer_id?: string | null
          provider_price_id?: string | null
          provider_status?: string | null
          provider_subscription_id?: string | null
          source?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_subscriptions_plan_key_fkey"
            columns: ["plan_key"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["key"]
          },
        ]
      }
      weekly_insights: {
        Row: {
          avg_score: number | null
          created_at: string
          encouragement: string | null
          focus_area: string | null
          id: string
          next_week_goals: string[] | null
          practice_time_seconds: number | null
          questions_answered: number | null
          score_change: number | null
          sessions_completed: number | null
          skills_declined: string[] | null
          skills_improved: string[] | null
          summary: string | null
          top_improvement: string | null
          user_id: string
          week_end: string
          week_start: string
        }
        Insert: {
          avg_score?: number | null
          created_at?: string
          encouragement?: string | null
          focus_area?: string | null
          id?: string
          next_week_goals?: string[] | null
          practice_time_seconds?: number | null
          questions_answered?: number | null
          score_change?: number | null
          sessions_completed?: number | null
          skills_declined?: string[] | null
          skills_improved?: string[] | null
          summary?: string | null
          top_improvement?: string | null
          user_id: string
          week_end: string
          week_start: string
        }
        Update: {
          avg_score?: number | null
          created_at?: string
          encouragement?: string | null
          focus_area?: string | null
          id?: string
          next_week_goals?: string[] | null
          practice_time_seconds?: number | null
          questions_answered?: number | null
          score_change?: number | null
          sessions_completed?: number | null
          skills_declined?: string[] | null
          skills_improved?: string[] | null
          summary?: string | null
          top_improvement?: string | null
          user_id?: string
          week_end?: string
          week_start?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      access_check: { Args: { p_ip: string; p_user_id: string }; Returns: Json }
      admin_block_ip: {
        Args: { p_expires_at?: string | null; p_network: string; p_reason?: string | null }
        Returns: Json
      }
      admin_block_user_ips: {
        Args: { p_include_shared?: boolean; p_reason?: string | null; p_user_id: string }
        Returns: Json
      }
      admin_check_target: { Args: { p_user_id: string }; Returns: Json }
      admin_enforcement_status: { Args: never; Returns: Json }
      admin_list_audit_log: {
        Args: { p_before_id?: number; p_limit?: number; p_user_id?: string }
        Returns: {
          action: string
          actor_email: string | null
          actor_id: string | null
          created_at: string
          id: number
          new_values: Json | null
          old_values: Json | null
          row_key: Json
          table_name: string
          target_email: string | null
          target_user_id: string | null
        }[]
      }
      admin_list_blocked_ips: {
        Args: never
        Returns: {
          accounts: number
          active: boolean
          created_at: string
          created_by_email: string | null
          expires_at: string | null
          id: number
          network: string
          reason: string | null
        }[]
      }
      admin_list_users: {
        Args: { p_user_id?: string }
        Returns: {
          ban_reason: string | null
          banned_until: string | null
          created_at: string
          email: string | null
          email_confirmed: boolean
          full_name: string | null
          ip_blocked: boolean
          ip_count: number
          is_admin: boolean
          last_ip: string | null
          last_seen_at: string | null
          last_sign_in_at: string | null
          plan_key: string | null
          plan_source: string | null
          providers: string[]
          roles: string[]
          user_id: string
        }[]
      }
      admin_network_accounts: {
        Args: { p_network: string }
        Returns: {
          email: string | null
          is_admin: boolean
          last_seen: string | null
          user_id: string
        }[]
      }
      admin_remove_limit_override: {
        Args: { p_resource: string; p_user_id: string }
        Returns: undefined
      }
      admin_revoke_sessions: { Args: { p_user_id: string }; Returns: number }
      admin_set_admin: {
        Args: { p_make_admin: boolean; p_user_id: string }
        Returns: undefined
      }
      admin_set_daily_token_override: {
        Args: { p_ceiling: number | null; p_user_id: string }
        Returns: undefined
      }
      admin_set_limit_override: {
        Args: {
          p_expires_at?: string | null
          p_hourly_limit?: number | null
          p_is_enabled?: boolean | null
          p_monthly_limit?: number | null
          p_reason?: string | null
          p_resource: string
          p_user_id: string
        }
        Returns: undefined
      }
      admin_set_user_plan: {
        Args: { p_note?: string | null; p_plan_key: string; p_user_id: string }
        Returns: undefined
      }
      admin_unblock_ip: { Args: { p_id: number }; Returns: undefined }
      admin_usage_by_user: {
        Args: { p_from: string; p_to: string }
        Returns: {
          calls: number
          completion_tokens: number
          cost_usd: number
          daily_limit: number | null
          email: string | null
          errors: number
          full_name: string | null
          last_call_at: string | null
          last_sign_in_at: string | null
          plan_key: string | null
          plan_source: string | null
          plan_status: string | null
          prompt_tokens: number
          requests: number
          retries: number
          role: string | null
          signed_up_at: string
          tokens: number
          tokens_today: number
          top_resource: string | null
          user_id: string
        }[]
      }
      admin_usage_calls: {
        Args: {
          p_before_id?: number
          p_from: string
          p_limit?: number
          p_resource?: string
          p_scope?: string
          p_to: string
          p_user_id?: string
        }
        Returns: {
          attempt: number
          completion_tokens: number
          cost_usd: number
          created_at: string
          duration_ms: number | null
          email: string | null
          error_code: string | null
          id: number
          metadata: Json
          model: string | null
          model_tier: string | null
          plan_key: string | null
          prompt_tokens: number
          provider: string
          request_id: string | null
          resource: string
          task: string | null
          total_tokens: number
          user_id: string | null
        }[]
      }
      admin_usage_overview: {
        Args: { p_from: string; p_to: string; p_tz?: string }
        Returns: Json
      }
      admin_user_ips: {
        Args: { p_user_id: string }
        Returns: {
          block_id: number | null
          blocked_by: string | null
          country: string | null
          first_seen: string
          hits: number
          ip: string
          last_seen: string
          other_accounts: number
          source: string
        }[]
      }
      admin_user_usage: {
        Args: { p_from: string; p_to: string; p_tz?: string; p_user_id: string }
        Returns: Json
      }
      calculate_profile_completeness: {
        Args: { p_user_id: string }
        Returns: number
      }
      check_request: { Args: never; Returns: undefined }
      clean_old_news_articles: { Args: never; Returns: undefined }
      consume_anonymous_edge_quota: {
        Args: {
          p_limit: number
          p_principal_hash: string
          p_resource: string
          p_window_minutes: number
        }
        Returns: number
      }
      consume_edge_function_quota: {
        Args: {
          p_limit: number
          p_resource: string
          p_user_id: string
          p_window_minutes: number
        }
        Returns: number
      }
      consume_plan_quota: {
        Args: { p_dry_run?: boolean; p_resource: string; p_user_id: string }
        Returns: Json
      }
      delete_user_data: { Args: { p_user: string }; Returns: Json }
      ensure_skill_tags: {
        Args: { p_categories?: string[]; p_names: string[] }
        Returns: {
          id: string
          name: string
          requested: string
        }[]
      }
      get_chat_prompt: {
        Args: { _focus_area?: string }
        Returns: {
          id: string
          name: string
          system_prompt: string
        }[]
      }
      get_my_token_activity: {
        Args: { p_limit?: number }
        Returns: {
          activity_id: string
          calls: number
          failed: boolean
          label: string | null
          resource: string
          started_at: string
          tasks: string[]
          tokens: number
        }[]
      }
      get_plan_usage: { Args: { p_user_id: string }; Returns: Json }
      get_user_profile_complete: { Args: { p_user_id: string }; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: { p_user_id: string }; Returns: boolean }
      is_whitelisted_admin: { Args: { _user_id: string }; Returns: boolean }
      log_activity: {
        Args: {
          _action: string
          _details?: Json
          _entity_id?: string
          _entity_type?: string
          _severity?: string
          _user_id: string
        }
        Returns: string
      }
      onboarding_runs_in_last_24h: {
        Args: { p_user_id: string }
        Returns: number
      }
      promote_to_admin: { Args: { _email: string }; Returns: boolean }
      record_user_ip: {
        Args: { p_country?: string | null; p_ip: string; p_user_agent?: string | null; p_user_id: string }
        Returns: undefined
      }
      refund_plan_quota: {
        Args: { p_resource: string; p_user_id: string }
        Returns: undefined
      }
      resolve_plan_limits: {
        Args: { p_resource: string; p_user_id: string }
        Returns: {
          daily_token_ceiling: number
          hourly_limit: number
          is_enabled: boolean
          max_model_tier: string
          max_tokens_per_call: number
          monthly_limit: number
          plan_key: string
        }[]
      }
      tokens_used_today: { Args: { p_user_id: string }; Returns: number }
      whoami: { Args: never; Returns: string }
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
