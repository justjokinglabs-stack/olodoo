import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."_locales" AS ENUM('en');
  CREATE TYPE "public"."enum_prompts_category" AS ENUM('Quick Fire', 'Brainstorms', 'Under Pressure', 'No Mercy', 'Social Skills');
  CREATE TYPE "public"."enum_prompts_play_style" AS ENUM('INDIVIDUAL · 3 ANSWERS', 'INDIVIDUAL · 1 ANSWER', 'ALL PLAYERS · TURN-TAKING', 'ALL PLAYERS');
  CREATE TYPE "public"."enum_prompts_difficulty" AS ENUM('Easy', 'Medium', 'Hard', 'Brutal');
  CREATE TYPE "public"."enum__prompts_v_version_category" AS ENUM('Quick Fire', 'Brainstorms', 'Under Pressure', 'No Mercy', 'Social Skills');
  CREATE TYPE "public"."enum__prompts_v_version_play_style" AS ENUM('INDIVIDUAL · 3 ANSWERS', 'INDIVIDUAL · 1 ANSWER', 'ALL PLAYERS · TURN-TAKING', 'ALL PLAYERS');
  CREATE TYPE "public"."enum__prompts_v_version_difficulty" AS ENUM('Easy', 'Medium', 'Hard', 'Brutal');
  CREATE TYPE "public"."enum_stems_tier" AS ENUM('tier1', 'tier2', 'tier3');
  CREATE TYPE "public"."enum_stems_difficulty" AS ENUM('easy', 'medium', 'hard');
  CREATE TYPE "public"."enum__stems_v_version_tier" AS ENUM('tier1', 'tier2', 'tier3');
  CREATE TYPE "public"."enum__stems_v_version_difficulty" AS ENUM('easy', 'medium', 'hard');
  CREATE TYPE "public"."enum_party_packs_game_mode" AS ENUM('fake_olodo', 'bomb_link', 'hivemind', 'fib_flame', 'crossfire');
  CREATE TYPE "public"."enum_party_packs_difficulty" AS ENUM('Easy', 'Medium', 'Hard');
  CREATE TYPE "public"."enum__party_packs_v_version_game_mode" AS ENUM('fake_olodo', 'bomb_link', 'hivemind', 'fib_flame', 'crossfire');
  CREATE TYPE "public"."enum__party_packs_v_version_difficulty" AS ENUM('Easy', 'Medium', 'Hard');
  CREATE TYPE "public"."enum_party_rooms_status" AS ENUM('lobby', 'playing', 'forfeit', 'victory', 'closed');
  CREATE TYPE "public"."enum_party_rooms_active_mode" AS ENUM('fake_olodo', 'bomb_link', 'hivemind', 'fib_flame', 'crossfire', 'word_jury', 'prompt_jury');
  CREATE TYPE "public"."enum__party_rooms_v_version_status" AS ENUM('lobby', 'playing', 'forfeit', 'victory', 'closed');
  CREATE TYPE "public"."enum__party_rooms_v_version_active_mode" AS ENUM('fake_olodo', 'bomb_link', 'hivemind', 'fib_flame', 'crossfire', 'word_jury', 'prompt_jury');
  CREATE TYPE "public"."enum_payload_llm_instructions_entity_type" AS ENUM('collection', 'global');
  CREATE TYPE "public"."enum_game_mechanics_jury_consensus_mode" AS ENUM('majority', 'two_votes', 'host_override');
  CREATE TYPE "public"."enum__game_mechanics_v_version_jury_consensus_mode" AS ENUM('majority', 'two_votes', 'host_override');
  CREATE TABLE "admins_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL,
  	"refresh_count" numeric,
  	"refreshed_at" timestamp(3) with time zone,
  	"label" varchar,
  	"type" varchar,
  	"metadata" jsonb
  );
  
  CREATE TABLE "admins" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"email" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"reset_password_requested_at" timestamp(3) with time zone,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "admins_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" uuid
  );
  
  CREATE TABLE "media" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"alt" varchar NOT NULL,
  	"_h_folders_id" uuid,
  	"prefix" varchar DEFAULT '',
  	"_objectkey" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"_stored" boolean,
  	"_transforms" jsonb,
  	"original_filename" varchar,
  	"original_url" varchar,
  	"original_mime_type" varchar,
  	"original_filesize" numeric,
  	"original_width" numeric,
  	"original_height" numeric,
  	"original_prefix" varchar,
  	"original__objectkey" varchar,
  	"original__stored" boolean,
  	"focal_x" numeric,
  	"focal_y" numeric
  );
  
  CREATE TABLE "media_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"tags_id" uuid,
  	"admins_id" uuid
  );
  
  CREATE TABLE "_media_v" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"parent_id" uuid,
  	"version_alt" varchar NOT NULL,
  	"version__h_folders_id" uuid,
  	"version_prefix" varchar DEFAULT '',
  	"version__objectkey" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version_url" varchar,
  	"version_thumbnail_u_r_l" varchar,
  	"version_filename" varchar,
  	"version_mime_type" varchar,
  	"version_filesize" numeric,
  	"version_width" numeric,
  	"version_height" numeric,
  	"version__stored" boolean,
  	"version__transforms" jsonb,
  	"version_original_filename" varchar,
  	"version_original_url" varchar,
  	"version_original_mime_type" varchar,
  	"version_original_filesize" numeric,
  	"version_original_width" numeric,
  	"version_original_height" numeric,
  	"version_original_prefix" varchar,
  	"version_original__objectkey" varchar,
  	"version_original__stored" boolean,
  	"version_focal_x" numeric,
  	"version_focal_y" numeric,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_media_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"tags_id" uuid,
  	"admins_id" uuid
  );
  
  CREATE TABLE "folders" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"_h_folders_id" uuid,
  	"name" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "folders_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" uuid
  );
  
  CREATE TABLE "_folders_v" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"parent_id" uuid,
  	"version__h_folders_id" uuid,
  	"version_name" varchar NOT NULL,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_folders_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" uuid
  );
  
  CREATE TABLE "tags" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"_h_tags_id" uuid,
  	"name" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "tags_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" uuid
  );
  
  CREATE TABLE "_tags_v" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"parent_id" uuid,
  	"version__h_tags_id" uuid,
  	"version_name" varchar NOT NULL,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_tags_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" uuid
  );
  
  CREATE TABLE "prompts" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"code" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"prompt" varchar NOT NULL,
  	"helper" varchar NOT NULL,
  	"category" "enum_prompts_category" NOT NULL,
  	"play_style" "enum_prompts_play_style" DEFAULT 'INDIVIDUAL · 3 ANSWERS' NOT NULL,
  	"answers_required" numeric DEFAULT 3 NOT NULL,
  	"difficulty" "enum_prompts_difficulty" DEFAULT 'Medium' NOT NULL,
  	"active" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "prompts_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" uuid
  );
  
  CREATE TABLE "_prompts_v" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"parent_id" uuid,
  	"version_code" varchar NOT NULL,
  	"version_slug" varchar NOT NULL,
  	"version_prompt" varchar NOT NULL,
  	"version_helper" varchar NOT NULL,
  	"version_category" "enum__prompts_v_version_category" NOT NULL,
  	"version_play_style" "enum__prompts_v_version_play_style" DEFAULT 'INDIVIDUAL · 3 ANSWERS' NOT NULL,
  	"version_answers_required" numeric DEFAULT 3 NOT NULL,
  	"version_difficulty" "enum__prompts_v_version_difficulty" DEFAULT 'Medium' NOT NULL,
  	"version_active" boolean DEFAULT true,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_prompts_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" uuid
  );
  
  CREATE TABLE "stems_sample_words" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"word" varchar NOT NULL
  );
  
  CREATE TABLE "stems" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"letters" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"tier" "enum_stems_tier" DEFAULT 'tier2' NOT NULL,
  	"difficulty" "enum_stems_difficulty" DEFAULT 'medium' NOT NULL,
  	"timer_seconds" numeric DEFAULT 5 NOT NULL,
  	"valid_word_count" numeric DEFAULT 35 NOT NULL,
  	"choke_rate" numeric DEFAULT 48,
  	"attempts_count" numeric DEFAULT 8400,
  	"active" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "stems_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" uuid
  );
  
  CREATE TABLE "_stems_v_version_sample_words" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"word" varchar NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_stems_v" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"parent_id" uuid,
  	"version_letters" varchar NOT NULL,
  	"version_slug" varchar NOT NULL,
  	"version_tier" "enum__stems_v_version_tier" DEFAULT 'tier2' NOT NULL,
  	"version_difficulty" "enum__stems_v_version_difficulty" DEFAULT 'medium' NOT NULL,
  	"version_timer_seconds" numeric DEFAULT 5 NOT NULL,
  	"version_valid_word_count" numeric DEFAULT 35 NOT NULL,
  	"version_choke_rate" numeric DEFAULT 48,
  	"version_attempts_count" numeric DEFAULT 8400,
  	"version_active" boolean DEFAULT true,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_stems_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" uuid
  );
  
  CREATE TABLE "party_packs_decoy_options" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"option" varchar NOT NULL
  );
  
  CREATE TABLE "party_packs_crossfire_pairs" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"directive" varchar,
  	"tile_label" varchar
  );
  
  CREATE TABLE "party_packs" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"code" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"title" varchar NOT NULL,
  	"game_mode" "enum_party_packs_game_mode" NOT NULL,
  	"category_hint" varchar NOT NULL,
  	"prompt_text" varchar NOT NULL,
  	"secret_word" varchar,
  	"truth_answer" varchar,
  	"timer_seconds" numeric DEFAULT 20 NOT NULL,
  	"difficulty" "enum_party_packs_difficulty" DEFAULT 'Medium' NOT NULL,
  	"active" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "party_packs_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" uuid
  );
  
  CREATE TABLE "_party_packs_v_version_decoy_options" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"option" varchar NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_party_packs_v_version_crossfire_pairs" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"directive" varchar,
  	"tile_label" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_party_packs_v" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"parent_id" uuid,
  	"version_code" varchar NOT NULL,
  	"version_slug" varchar NOT NULL,
  	"version_title" varchar NOT NULL,
  	"version_game_mode" "enum__party_packs_v_version_game_mode" NOT NULL,
  	"version_category_hint" varchar NOT NULL,
  	"version_prompt_text" varchar NOT NULL,
  	"version_secret_word" varchar,
  	"version_truth_answer" varchar,
  	"version_timer_seconds" numeric DEFAULT 20 NOT NULL,
  	"version_difficulty" "enum__party_packs_v_version_difficulty" DEFAULT 'Medium' NOT NULL,
  	"version_active" boolean DEFAULT true,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_party_packs_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" uuid
  );
  
  CREATE TABLE "party_rooms" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"room_code" varchar NOT NULL,
  	"status" "enum_party_rooms_status" DEFAULT 'lobby' NOT NULL,
  	"active_mode" "enum_party_rooms_active_mode" DEFAULT 'fake_olodo' NOT NULL,
  	"host_player_id" varchar NOT NULL,
  	"strike_threshold" numeric DEFAULT 3 NOT NULL,
  	"round" numeric DEFAULT 1 NOT NULL,
  	"version" numeric DEFAULT 1 NOT NULL,
  	"players" jsonb NOT NULL,
  	"player_secrets" jsonb NOT NULL,
  	"mode_state" jsonb NOT NULL,
  	"last_activity_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "party_rooms_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" uuid
  );
  
  CREATE TABLE "_party_rooms_v" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"parent_id" uuid,
  	"version_room_code" varchar NOT NULL,
  	"version_status" "enum__party_rooms_v_version_status" DEFAULT 'lobby' NOT NULL,
  	"version_active_mode" "enum__party_rooms_v_version_active_mode" DEFAULT 'fake_olodo' NOT NULL,
  	"version_host_player_id" varchar NOT NULL,
  	"version_strike_threshold" numeric DEFAULT 3 NOT NULL,
  	"version_round" numeric DEFAULT 1 NOT NULL,
  	"version_version" numeric DEFAULT 1 NOT NULL,
  	"version_players" jsonb NOT NULL,
  	"version_player_secrets" jsonb NOT NULL,
  	"version_mode_state" jsonb NOT NULL,
  	"version_last_activity_at" timestamp(3) with time zone,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_party_rooms_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" uuid
  );
  
  CREATE TABLE "audit_logs" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"actor_name" varchar NOT NULL,
  	"action_code" varchar NOT NULL,
  	"resource_key" varchar NOT NULL,
  	"summary" varchar NOT NULL,
  	"diff_snapshot" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "audit_logs_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" uuid
  );
  
  CREATE TABLE "_audit_logs_v" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"parent_id" uuid,
  	"version_actor_name" varchar NOT NULL,
  	"version_action_code" varchar NOT NULL,
  	"version_resource_key" varchar NOT NULL,
  	"version_summary" varchar NOT NULL,
  	"version_diff_snapshot" jsonb,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_audit_logs_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" uuid
  );
  
  CREATE TABLE "payload_kv" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"key" varchar NOT NULL,
  	"data" jsonb NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"global_slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" uuid,
  	"media_id" uuid,
  	"folders_id" uuid,
  	"tags_id" uuid,
  	"prompts_id" uuid,
  	"stems_id" uuid,
  	"party_packs_id" uuid,
  	"party_rooms_id" uuid,
  	"audit_logs_id" uuid
  );
  
  CREATE TABLE "payload_preferences" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"key" varchar,
  	"value" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_preferences_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" uuid
  );
  
  CREATE TABLE "payload_migrations" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"name" varchar,
  	"batch" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_llm_instructions" (
  	"id" varchar PRIMARY KEY NOT NULL,
  	"entity_slug" varchar NOT NULL,
  	"entity_type" "enum_payload_llm_instructions_entity_type" NOT NULL,
  	"additional_instructions" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_llm_instructions_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" varchar NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" uuid
  );
  
  CREATE TABLE "game_mechanics_safe_forfeits" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar NOT NULL
  );
  
  CREATE TABLE "game_mechanics" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"quick_fire_seconds" numeric DEFAULT 5 NOT NULL,
  	"social_skills_seconds" numeric DEFAULT 10 NOT NULL,
  	"multi_answer_seconds" numeric DEFAULT 5 NOT NULL,
  	"bluff_input_seconds" numeric DEFAULT 20 NOT NULL,
  	"hivemind_seconds" numeric DEFAULT 6 NOT NULL,
  	"bomb_min_fuse_seconds" numeric DEFAULT 15 NOT NULL,
  	"bomb_max_fuse_seconds" numeric DEFAULT 28 NOT NULL,
  	"default_strike_threshold" numeric DEFAULT 3 NOT NULL,
  	"max_party_devices" numeric DEFAULT 10 NOT NULL,
  	"jury_consensus_mode" "enum_game_mechanics_jury_consensus_mode" DEFAULT 'majority' NOT NULL,
  	"enable_on_screen_timer" boolean DEFAULT true,
  	"enable_forfeit_randomizer" boolean DEFAULT true,
  	"enable_audio_haptics" boolean DEFAULT true,
  	"strict_safe_play_mode" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "game_mechanics_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" uuid
  );
  
  CREATE TABLE "_game_mechanics_v_version_safe_forfeits" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"text" varchar NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_game_mechanics_v" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"version_quick_fire_seconds" numeric DEFAULT 5 NOT NULL,
  	"version_social_skills_seconds" numeric DEFAULT 10 NOT NULL,
  	"version_multi_answer_seconds" numeric DEFAULT 5 NOT NULL,
  	"version_bluff_input_seconds" numeric DEFAULT 20 NOT NULL,
  	"version_hivemind_seconds" numeric DEFAULT 6 NOT NULL,
  	"version_bomb_min_fuse_seconds" numeric DEFAULT 15 NOT NULL,
  	"version_bomb_max_fuse_seconds" numeric DEFAULT 28 NOT NULL,
  	"version_default_strike_threshold" numeric DEFAULT 3 NOT NULL,
  	"version_max_party_devices" numeric DEFAULT 10 NOT NULL,
  	"version_jury_consensus_mode" "enum__game_mechanics_v_version_jury_consensus_mode" DEFAULT 'majority' NOT NULL,
  	"version_enable_on_screen_timer" boolean DEFAULT true,
  	"version_enable_forfeit_randomizer" boolean DEFAULT true,
  	"version_enable_audio_haptics" boolean DEFAULT true,
  	"version_strict_safe_play_mode" boolean DEFAULT true,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_game_mechanics_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" uuid
  );
  
  ALTER TABLE "admins_sessions" ADD CONSTRAINT "admins_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "admins_rels" ADD CONSTRAINT "admins_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "admins_rels" ADD CONSTRAINT "admins_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "media" ADD CONSTRAINT "media__h_folders_id_folders_id_fk" FOREIGN KEY ("_h_folders_id") REFERENCES "public"."folders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "media_rels" ADD CONSTRAINT "media_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "media_rels" ADD CONSTRAINT "media_rels_tags_fk" FOREIGN KEY ("tags_id") REFERENCES "public"."tags"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "media_rels" ADD CONSTRAINT "media_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_media_v" ADD CONSTRAINT "_media_v_parent_id_media_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_media_v" ADD CONSTRAINT "_media_v_version__h_folders_id_folders_id_fk" FOREIGN KEY ("version__h_folders_id") REFERENCES "public"."folders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_media_v_rels" ADD CONSTRAINT "_media_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_media_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_media_v_rels" ADD CONSTRAINT "_media_v_rels_tags_fk" FOREIGN KEY ("tags_id") REFERENCES "public"."tags"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_media_v_rels" ADD CONSTRAINT "_media_v_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "folders" ADD CONSTRAINT "folders__h_folders_id_folders_id_fk" FOREIGN KEY ("_h_folders_id") REFERENCES "public"."folders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "folders_rels" ADD CONSTRAINT "folders_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."folders"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "folders_rels" ADD CONSTRAINT "folders_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_folders_v" ADD CONSTRAINT "_folders_v_parent_id_folders_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."folders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_folders_v" ADD CONSTRAINT "_folders_v_version__h_folders_id_folders_id_fk" FOREIGN KEY ("version__h_folders_id") REFERENCES "public"."folders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_folders_v_rels" ADD CONSTRAINT "_folders_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_folders_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_folders_v_rels" ADD CONSTRAINT "_folders_v_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "tags" ADD CONSTRAINT "tags__h_tags_id_tags_id_fk" FOREIGN KEY ("_h_tags_id") REFERENCES "public"."tags"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "tags_rels" ADD CONSTRAINT "tags_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."tags"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "tags_rels" ADD CONSTRAINT "tags_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_tags_v" ADD CONSTRAINT "_tags_v_parent_id_tags_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."tags"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_tags_v" ADD CONSTRAINT "_tags_v_version__h_tags_id_tags_id_fk" FOREIGN KEY ("version__h_tags_id") REFERENCES "public"."tags"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_tags_v_rels" ADD CONSTRAINT "_tags_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_tags_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_tags_v_rels" ADD CONSTRAINT "_tags_v_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "prompts_rels" ADD CONSTRAINT "prompts_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."prompts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "prompts_rels" ADD CONSTRAINT "prompts_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_prompts_v" ADD CONSTRAINT "_prompts_v_parent_id_prompts_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."prompts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_prompts_v_rels" ADD CONSTRAINT "_prompts_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_prompts_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_prompts_v_rels" ADD CONSTRAINT "_prompts_v_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "stems_sample_words" ADD CONSTRAINT "stems_sample_words_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."stems"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "stems_rels" ADD CONSTRAINT "stems_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."stems"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "stems_rels" ADD CONSTRAINT "stems_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_stems_v_version_sample_words" ADD CONSTRAINT "_stems_v_version_sample_words_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_stems_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_stems_v" ADD CONSTRAINT "_stems_v_parent_id_stems_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."stems"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_stems_v_rels" ADD CONSTRAINT "_stems_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_stems_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_stems_v_rels" ADD CONSTRAINT "_stems_v_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "party_packs_decoy_options" ADD CONSTRAINT "party_packs_decoy_options_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."party_packs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "party_packs_crossfire_pairs" ADD CONSTRAINT "party_packs_crossfire_pairs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."party_packs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "party_packs_rels" ADD CONSTRAINT "party_packs_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."party_packs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "party_packs_rels" ADD CONSTRAINT "party_packs_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_party_packs_v_version_decoy_options" ADD CONSTRAINT "_party_packs_v_version_decoy_options_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_party_packs_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_party_packs_v_version_crossfire_pairs" ADD CONSTRAINT "_party_packs_v_version_crossfire_pairs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_party_packs_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_party_packs_v" ADD CONSTRAINT "_party_packs_v_parent_id_party_packs_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."party_packs"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_party_packs_v_rels" ADD CONSTRAINT "_party_packs_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_party_packs_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_party_packs_v_rels" ADD CONSTRAINT "_party_packs_v_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "party_rooms_rels" ADD CONSTRAINT "party_rooms_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."party_rooms"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "party_rooms_rels" ADD CONSTRAINT "party_rooms_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_party_rooms_v" ADD CONSTRAINT "_party_rooms_v_parent_id_party_rooms_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."party_rooms"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_party_rooms_v_rels" ADD CONSTRAINT "_party_rooms_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_party_rooms_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_party_rooms_v_rels" ADD CONSTRAINT "_party_rooms_v_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "audit_logs_rels" ADD CONSTRAINT "audit_logs_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."audit_logs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "audit_logs_rels" ADD CONSTRAINT "audit_logs_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_audit_logs_v" ADD CONSTRAINT "_audit_logs_v_parent_id_audit_logs_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."audit_logs"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_audit_logs_v_rels" ADD CONSTRAINT "_audit_logs_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_audit_logs_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_audit_logs_v_rels" ADD CONSTRAINT "_audit_logs_v_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_locked_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_folders_fk" FOREIGN KEY ("folders_id") REFERENCES "public"."folders"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_tags_fk" FOREIGN KEY ("tags_id") REFERENCES "public"."tags"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_prompts_fk" FOREIGN KEY ("prompts_id") REFERENCES "public"."prompts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_stems_fk" FOREIGN KEY ("stems_id") REFERENCES "public"."stems"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_party_packs_fk" FOREIGN KEY ("party_packs_id") REFERENCES "public"."party_packs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_party_rooms_fk" FOREIGN KEY ("party_rooms_id") REFERENCES "public"."party_rooms"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_audit_logs_fk" FOREIGN KEY ("audit_logs_id") REFERENCES "public"."audit_logs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_preferences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_llm_instructions_rels" ADD CONSTRAINT "payload_llm_instructions_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_llm_instructions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_llm_instructions_rels" ADD CONSTRAINT "payload_llm_instructions_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "game_mechanics_safe_forfeits" ADD CONSTRAINT "game_mechanics_safe_forfeits_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."game_mechanics"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "game_mechanics_rels" ADD CONSTRAINT "game_mechanics_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."game_mechanics"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "game_mechanics_rels" ADD CONSTRAINT "game_mechanics_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_game_mechanics_v_version_safe_forfeits" ADD CONSTRAINT "_game_mechanics_v_version_safe_forfeits_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_game_mechanics_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_game_mechanics_v_rels" ADD CONSTRAINT "_game_mechanics_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_game_mechanics_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_game_mechanics_v_rels" ADD CONSTRAINT "_game_mechanics_v_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "admins_sessions_order_idx" ON "admins_sessions" USING btree ("_order");
  CREATE INDEX "admins_sessions_parent_id_idx" ON "admins_sessions" USING btree ("_parent_id");
  CREATE INDEX "admins_updated_at_idx" ON "admins" USING btree ("updated_at");
  CREATE INDEX "admins_created_at_idx" ON "admins" USING btree ("created_at");
  CREATE UNIQUE INDEX "admins_email_idx" ON "admins" USING btree ("email");
  CREATE INDEX "admins_rels_order_idx" ON "admins_rels" USING btree ("order");
  CREATE INDEX "admins_rels_parent_idx" ON "admins_rels" USING btree ("parent_id");
  CREATE INDEX "admins_rels_path_idx" ON "admins_rels" USING btree ("path");
  CREATE INDEX "admins_rels_admins_id_idx" ON "admins_rels" USING btree ("admins_id");
  CREATE INDEX "media__h_folders_idx" ON "media" USING btree ("_h_folders_id");
  CREATE INDEX "media_updated_at_idx" ON "media" USING btree ("updated_at");
  CREATE INDEX "media_created_at_idx" ON "media" USING btree ("created_at");
  CREATE UNIQUE INDEX "media_filename_idx" ON "media" USING btree ("filename");
  CREATE INDEX "media_original_original_filename_idx" ON "media" USING btree ("original_filename");
  CREATE INDEX "media_rels_order_idx" ON "media_rels" USING btree ("order");
  CREATE INDEX "media_rels_parent_idx" ON "media_rels" USING btree ("parent_id");
  CREATE INDEX "media_rels_path_idx" ON "media_rels" USING btree ("path");
  CREATE INDEX "media_rels_tags_id_idx" ON "media_rels" USING btree ("tags_id");
  CREATE INDEX "media_rels_admins_id_idx" ON "media_rels" USING btree ("admins_id");
  CREATE INDEX "_media_v_parent_idx" ON "_media_v" USING btree ("parent_id");
  CREATE INDEX "_media_v_version_version__h_folders_idx" ON "_media_v" USING btree ("version__h_folders_id");
  CREATE INDEX "_media_v_version_version_updated_at_idx" ON "_media_v" USING btree ("version_updated_at");
  CREATE INDEX "_media_v_version_version_created_at_idx" ON "_media_v" USING btree ("version_created_at");
  CREATE INDEX "_media_v_version_version_filename_idx" ON "_media_v" USING btree ("version_filename");
  CREATE INDEX "_media_v_version_original_version_original_filename_idx" ON "_media_v" USING btree ("version_original_filename");
  CREATE INDEX "_media_v_created_at_idx" ON "_media_v" USING btree ("created_at");
  CREATE INDEX "_media_v_updated_at_idx" ON "_media_v" USING btree ("updated_at");
  CREATE INDEX "_media_v_rels_order_idx" ON "_media_v_rels" USING btree ("order");
  CREATE INDEX "_media_v_rels_parent_idx" ON "_media_v_rels" USING btree ("parent_id");
  CREATE INDEX "_media_v_rels_path_idx" ON "_media_v_rels" USING btree ("path");
  CREATE INDEX "_media_v_rels_tags_id_idx" ON "_media_v_rels" USING btree ("tags_id");
  CREATE INDEX "_media_v_rels_admins_id_idx" ON "_media_v_rels" USING btree ("admins_id");
  CREATE INDEX "folders__h_folders_idx" ON "folders" USING btree ("_h_folders_id");
  CREATE INDEX "folders_updated_at_idx" ON "folders" USING btree ("updated_at");
  CREATE INDEX "folders_created_at_idx" ON "folders" USING btree ("created_at");
  CREATE INDEX "folders_rels_order_idx" ON "folders_rels" USING btree ("order");
  CREATE INDEX "folders_rels_parent_idx" ON "folders_rels" USING btree ("parent_id");
  CREATE INDEX "folders_rels_path_idx" ON "folders_rels" USING btree ("path");
  CREATE INDEX "folders_rels_admins_id_idx" ON "folders_rels" USING btree ("admins_id");
  CREATE INDEX "_folders_v_parent_idx" ON "_folders_v" USING btree ("parent_id");
  CREATE INDEX "_folders_v_version_version__h_folders_idx" ON "_folders_v" USING btree ("version__h_folders_id");
  CREATE INDEX "_folders_v_version_version_updated_at_idx" ON "_folders_v" USING btree ("version_updated_at");
  CREATE INDEX "_folders_v_version_version_created_at_idx" ON "_folders_v" USING btree ("version_created_at");
  CREATE INDEX "_folders_v_created_at_idx" ON "_folders_v" USING btree ("created_at");
  CREATE INDEX "_folders_v_updated_at_idx" ON "_folders_v" USING btree ("updated_at");
  CREATE INDEX "_folders_v_rels_order_idx" ON "_folders_v_rels" USING btree ("order");
  CREATE INDEX "_folders_v_rels_parent_idx" ON "_folders_v_rels" USING btree ("parent_id");
  CREATE INDEX "_folders_v_rels_path_idx" ON "_folders_v_rels" USING btree ("path");
  CREATE INDEX "_folders_v_rels_admins_id_idx" ON "_folders_v_rels" USING btree ("admins_id");
  CREATE INDEX "tags__h_tags_idx" ON "tags" USING btree ("_h_tags_id");
  CREATE INDEX "tags_updated_at_idx" ON "tags" USING btree ("updated_at");
  CREATE INDEX "tags_created_at_idx" ON "tags" USING btree ("created_at");
  CREATE INDEX "tags_rels_order_idx" ON "tags_rels" USING btree ("order");
  CREATE INDEX "tags_rels_parent_idx" ON "tags_rels" USING btree ("parent_id");
  CREATE INDEX "tags_rels_path_idx" ON "tags_rels" USING btree ("path");
  CREATE INDEX "tags_rels_admins_id_idx" ON "tags_rels" USING btree ("admins_id");
  CREATE INDEX "_tags_v_parent_idx" ON "_tags_v" USING btree ("parent_id");
  CREATE INDEX "_tags_v_version_version__h_tags_idx" ON "_tags_v" USING btree ("version__h_tags_id");
  CREATE INDEX "_tags_v_version_version_updated_at_idx" ON "_tags_v" USING btree ("version_updated_at");
  CREATE INDEX "_tags_v_version_version_created_at_idx" ON "_tags_v" USING btree ("version_created_at");
  CREATE INDEX "_tags_v_created_at_idx" ON "_tags_v" USING btree ("created_at");
  CREATE INDEX "_tags_v_updated_at_idx" ON "_tags_v" USING btree ("updated_at");
  CREATE INDEX "_tags_v_rels_order_idx" ON "_tags_v_rels" USING btree ("order");
  CREATE INDEX "_tags_v_rels_parent_idx" ON "_tags_v_rels" USING btree ("parent_id");
  CREATE INDEX "_tags_v_rels_path_idx" ON "_tags_v_rels" USING btree ("path");
  CREATE INDEX "_tags_v_rels_admins_id_idx" ON "_tags_v_rels" USING btree ("admins_id");
  CREATE UNIQUE INDEX "prompts_code_idx" ON "prompts" USING btree ("code");
  CREATE UNIQUE INDEX "prompts_slug_idx" ON "prompts" USING btree ("slug");
  CREATE INDEX "prompts_category_idx" ON "prompts" USING btree ("category");
  CREATE INDEX "prompts_updated_at_idx" ON "prompts" USING btree ("updated_at");
  CREATE INDEX "prompts_created_at_idx" ON "prompts" USING btree ("created_at");
  CREATE INDEX "prompts_rels_order_idx" ON "prompts_rels" USING btree ("order");
  CREATE INDEX "prompts_rels_parent_idx" ON "prompts_rels" USING btree ("parent_id");
  CREATE INDEX "prompts_rels_path_idx" ON "prompts_rels" USING btree ("path");
  CREATE INDEX "prompts_rels_admins_id_idx" ON "prompts_rels" USING btree ("admins_id");
  CREATE INDEX "_prompts_v_parent_idx" ON "_prompts_v" USING btree ("parent_id");
  CREATE INDEX "_prompts_v_version_version_code_idx" ON "_prompts_v" USING btree ("version_code");
  CREATE INDEX "_prompts_v_version_version_slug_idx" ON "_prompts_v" USING btree ("version_slug");
  CREATE INDEX "_prompts_v_version_version_category_idx" ON "_prompts_v" USING btree ("version_category");
  CREATE INDEX "_prompts_v_version_version_updated_at_idx" ON "_prompts_v" USING btree ("version_updated_at");
  CREATE INDEX "_prompts_v_version_version_created_at_idx" ON "_prompts_v" USING btree ("version_created_at");
  CREATE INDEX "_prompts_v_created_at_idx" ON "_prompts_v" USING btree ("created_at");
  CREATE INDEX "_prompts_v_updated_at_idx" ON "_prompts_v" USING btree ("updated_at");
  CREATE INDEX "_prompts_v_rels_order_idx" ON "_prompts_v_rels" USING btree ("order");
  CREATE INDEX "_prompts_v_rels_parent_idx" ON "_prompts_v_rels" USING btree ("parent_id");
  CREATE INDEX "_prompts_v_rels_path_idx" ON "_prompts_v_rels" USING btree ("path");
  CREATE INDEX "_prompts_v_rels_admins_id_idx" ON "_prompts_v_rels" USING btree ("admins_id");
  CREATE INDEX "stems_sample_words_order_idx" ON "stems_sample_words" USING btree ("_order");
  CREATE INDEX "stems_sample_words_parent_id_idx" ON "stems_sample_words" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "stems_letters_idx" ON "stems" USING btree ("letters");
  CREATE UNIQUE INDEX "stems_slug_idx" ON "stems" USING btree ("slug");
  CREATE INDEX "stems_updated_at_idx" ON "stems" USING btree ("updated_at");
  CREATE INDEX "stems_created_at_idx" ON "stems" USING btree ("created_at");
  CREATE INDEX "stems_rels_order_idx" ON "stems_rels" USING btree ("order");
  CREATE INDEX "stems_rels_parent_idx" ON "stems_rels" USING btree ("parent_id");
  CREATE INDEX "stems_rels_path_idx" ON "stems_rels" USING btree ("path");
  CREATE INDEX "stems_rels_admins_id_idx" ON "stems_rels" USING btree ("admins_id");
  CREATE INDEX "_stems_v_version_sample_words_order_idx" ON "_stems_v_version_sample_words" USING btree ("_order");
  CREATE INDEX "_stems_v_version_sample_words_parent_id_idx" ON "_stems_v_version_sample_words" USING btree ("_parent_id");
  CREATE INDEX "_stems_v_parent_idx" ON "_stems_v" USING btree ("parent_id");
  CREATE INDEX "_stems_v_version_version_letters_idx" ON "_stems_v" USING btree ("version_letters");
  CREATE INDEX "_stems_v_version_version_slug_idx" ON "_stems_v" USING btree ("version_slug");
  CREATE INDEX "_stems_v_version_version_updated_at_idx" ON "_stems_v" USING btree ("version_updated_at");
  CREATE INDEX "_stems_v_version_version_created_at_idx" ON "_stems_v" USING btree ("version_created_at");
  CREATE INDEX "_stems_v_created_at_idx" ON "_stems_v" USING btree ("created_at");
  CREATE INDEX "_stems_v_updated_at_idx" ON "_stems_v" USING btree ("updated_at");
  CREATE INDEX "_stems_v_rels_order_idx" ON "_stems_v_rels" USING btree ("order");
  CREATE INDEX "_stems_v_rels_parent_idx" ON "_stems_v_rels" USING btree ("parent_id");
  CREATE INDEX "_stems_v_rels_path_idx" ON "_stems_v_rels" USING btree ("path");
  CREATE INDEX "_stems_v_rels_admins_id_idx" ON "_stems_v_rels" USING btree ("admins_id");
  CREATE INDEX "party_packs_decoy_options_order_idx" ON "party_packs_decoy_options" USING btree ("_order");
  CREATE INDEX "party_packs_decoy_options_parent_id_idx" ON "party_packs_decoy_options" USING btree ("_parent_id");
  CREATE INDEX "party_packs_crossfire_pairs_order_idx" ON "party_packs_crossfire_pairs" USING btree ("_order");
  CREATE INDEX "party_packs_crossfire_pairs_parent_id_idx" ON "party_packs_crossfire_pairs" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "party_packs_code_idx" ON "party_packs" USING btree ("code");
  CREATE UNIQUE INDEX "party_packs_slug_idx" ON "party_packs" USING btree ("slug");
  CREATE INDEX "party_packs_game_mode_idx" ON "party_packs" USING btree ("game_mode");
  CREATE INDEX "party_packs_updated_at_idx" ON "party_packs" USING btree ("updated_at");
  CREATE INDEX "party_packs_created_at_idx" ON "party_packs" USING btree ("created_at");
  CREATE INDEX "party_packs_rels_order_idx" ON "party_packs_rels" USING btree ("order");
  CREATE INDEX "party_packs_rels_parent_idx" ON "party_packs_rels" USING btree ("parent_id");
  CREATE INDEX "party_packs_rels_path_idx" ON "party_packs_rels" USING btree ("path");
  CREATE INDEX "party_packs_rels_admins_id_idx" ON "party_packs_rels" USING btree ("admins_id");
  CREATE INDEX "_party_packs_v_version_decoy_options_order_idx" ON "_party_packs_v_version_decoy_options" USING btree ("_order");
  CREATE INDEX "_party_packs_v_version_decoy_options_parent_id_idx" ON "_party_packs_v_version_decoy_options" USING btree ("_parent_id");
  CREATE INDEX "_party_packs_v_version_crossfire_pairs_order_idx" ON "_party_packs_v_version_crossfire_pairs" USING btree ("_order");
  CREATE INDEX "_party_packs_v_version_crossfire_pairs_parent_id_idx" ON "_party_packs_v_version_crossfire_pairs" USING btree ("_parent_id");
  CREATE INDEX "_party_packs_v_parent_idx" ON "_party_packs_v" USING btree ("parent_id");
  CREATE INDEX "_party_packs_v_version_version_code_idx" ON "_party_packs_v" USING btree ("version_code");
  CREATE INDEX "_party_packs_v_version_version_slug_idx" ON "_party_packs_v" USING btree ("version_slug");
  CREATE INDEX "_party_packs_v_version_version_game_mode_idx" ON "_party_packs_v" USING btree ("version_game_mode");
  CREATE INDEX "_party_packs_v_version_version_updated_at_idx" ON "_party_packs_v" USING btree ("version_updated_at");
  CREATE INDEX "_party_packs_v_version_version_created_at_idx" ON "_party_packs_v" USING btree ("version_created_at");
  CREATE INDEX "_party_packs_v_created_at_idx" ON "_party_packs_v" USING btree ("created_at");
  CREATE INDEX "_party_packs_v_updated_at_idx" ON "_party_packs_v" USING btree ("updated_at");
  CREATE INDEX "_party_packs_v_rels_order_idx" ON "_party_packs_v_rels" USING btree ("order");
  CREATE INDEX "_party_packs_v_rels_parent_idx" ON "_party_packs_v_rels" USING btree ("parent_id");
  CREATE INDEX "_party_packs_v_rels_path_idx" ON "_party_packs_v_rels" USING btree ("path");
  CREATE INDEX "_party_packs_v_rels_admins_id_idx" ON "_party_packs_v_rels" USING btree ("admins_id");
  CREATE UNIQUE INDEX "party_rooms_room_code_idx" ON "party_rooms" USING btree ("room_code");
  CREATE INDEX "party_rooms_status_idx" ON "party_rooms" USING btree ("status");
  CREATE INDEX "party_rooms_last_activity_at_idx" ON "party_rooms" USING btree ("last_activity_at");
  CREATE INDEX "party_rooms_updated_at_idx" ON "party_rooms" USING btree ("updated_at");
  CREATE INDEX "party_rooms_created_at_idx" ON "party_rooms" USING btree ("created_at");
  CREATE INDEX "party_rooms_rels_order_idx" ON "party_rooms_rels" USING btree ("order");
  CREATE INDEX "party_rooms_rels_parent_idx" ON "party_rooms_rels" USING btree ("parent_id");
  CREATE INDEX "party_rooms_rels_path_idx" ON "party_rooms_rels" USING btree ("path");
  CREATE INDEX "party_rooms_rels_admins_id_idx" ON "party_rooms_rels" USING btree ("admins_id");
  CREATE INDEX "_party_rooms_v_parent_idx" ON "_party_rooms_v" USING btree ("parent_id");
  CREATE INDEX "_party_rooms_v_version_version_room_code_idx" ON "_party_rooms_v" USING btree ("version_room_code");
  CREATE INDEX "_party_rooms_v_version_version_status_idx" ON "_party_rooms_v" USING btree ("version_status");
  CREATE INDEX "_party_rooms_v_version_version_last_activity_at_idx" ON "_party_rooms_v" USING btree ("version_last_activity_at");
  CREATE INDEX "_party_rooms_v_version_version_updated_at_idx" ON "_party_rooms_v" USING btree ("version_updated_at");
  CREATE INDEX "_party_rooms_v_version_version_created_at_idx" ON "_party_rooms_v" USING btree ("version_created_at");
  CREATE INDEX "_party_rooms_v_created_at_idx" ON "_party_rooms_v" USING btree ("created_at");
  CREATE INDEX "_party_rooms_v_updated_at_idx" ON "_party_rooms_v" USING btree ("updated_at");
  CREATE INDEX "_party_rooms_v_rels_order_idx" ON "_party_rooms_v_rels" USING btree ("order");
  CREATE INDEX "_party_rooms_v_rels_parent_idx" ON "_party_rooms_v_rels" USING btree ("parent_id");
  CREATE INDEX "_party_rooms_v_rels_path_idx" ON "_party_rooms_v_rels" USING btree ("path");
  CREATE INDEX "_party_rooms_v_rels_admins_id_idx" ON "_party_rooms_v_rels" USING btree ("admins_id");
  CREATE INDEX "audit_logs_action_code_idx" ON "audit_logs" USING btree ("action_code");
  CREATE INDEX "audit_logs_updated_at_idx" ON "audit_logs" USING btree ("updated_at");
  CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs" USING btree ("created_at");
  CREATE INDEX "audit_logs_rels_order_idx" ON "audit_logs_rels" USING btree ("order");
  CREATE INDEX "audit_logs_rels_parent_idx" ON "audit_logs_rels" USING btree ("parent_id");
  CREATE INDEX "audit_logs_rels_path_idx" ON "audit_logs_rels" USING btree ("path");
  CREATE INDEX "audit_logs_rels_admins_id_idx" ON "audit_logs_rels" USING btree ("admins_id");
  CREATE INDEX "_audit_logs_v_parent_idx" ON "_audit_logs_v" USING btree ("parent_id");
  CREATE INDEX "_audit_logs_v_version_version_action_code_idx" ON "_audit_logs_v" USING btree ("version_action_code");
  CREATE INDEX "_audit_logs_v_version_version_updated_at_idx" ON "_audit_logs_v" USING btree ("version_updated_at");
  CREATE INDEX "_audit_logs_v_version_version_created_at_idx" ON "_audit_logs_v" USING btree ("version_created_at");
  CREATE INDEX "_audit_logs_v_created_at_idx" ON "_audit_logs_v" USING btree ("created_at");
  CREATE INDEX "_audit_logs_v_updated_at_idx" ON "_audit_logs_v" USING btree ("updated_at");
  CREATE INDEX "_audit_logs_v_rels_order_idx" ON "_audit_logs_v_rels" USING btree ("order");
  CREATE INDEX "_audit_logs_v_rels_parent_idx" ON "_audit_logs_v_rels" USING btree ("parent_id");
  CREATE INDEX "_audit_logs_v_rels_path_idx" ON "_audit_logs_v_rels" USING btree ("path");
  CREATE INDEX "_audit_logs_v_rels_admins_id_idx" ON "_audit_logs_v_rels" USING btree ("admins_id");
  CREATE UNIQUE INDEX "payload_kv_key_idx" ON "payload_kv" USING btree ("key");
  CREATE INDEX "payload_locked_documents_global_slug_idx" ON "payload_locked_documents" USING btree ("global_slug");
  CREATE INDEX "payload_locked_documents_updated_at_idx" ON "payload_locked_documents" USING btree ("updated_at");
  CREATE INDEX "payload_locked_documents_created_at_idx" ON "payload_locked_documents" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_rels_order_idx" ON "payload_locked_documents_rels" USING btree ("order");
  CREATE INDEX "payload_locked_documents_rels_parent_idx" ON "payload_locked_documents_rels" USING btree ("parent_id");
  CREATE INDEX "payload_locked_documents_rels_path_idx" ON "payload_locked_documents_rels" USING btree ("path");
  CREATE INDEX "payload_locked_documents_rels_admins_id_idx" ON "payload_locked_documents_rels" USING btree ("admins_id");
  CREATE INDEX "payload_locked_documents_rels_media_id_idx" ON "payload_locked_documents_rels" USING btree ("media_id");
  CREATE INDEX "payload_locked_documents_rels_folders_id_idx" ON "payload_locked_documents_rels" USING btree ("folders_id");
  CREATE INDEX "payload_locked_documents_rels_tags_id_idx" ON "payload_locked_documents_rels" USING btree ("tags_id");
  CREATE INDEX "payload_locked_documents_rels_prompts_id_idx" ON "payload_locked_documents_rels" USING btree ("prompts_id");
  CREATE INDEX "payload_locked_documents_rels_stems_id_idx" ON "payload_locked_documents_rels" USING btree ("stems_id");
  CREATE INDEX "payload_locked_documents_rels_party_packs_id_idx" ON "payload_locked_documents_rels" USING btree ("party_packs_id");
  CREATE INDEX "payload_locked_documents_rels_party_rooms_id_idx" ON "payload_locked_documents_rels" USING btree ("party_rooms_id");
  CREATE INDEX "payload_locked_documents_rels_audit_logs_id_idx" ON "payload_locked_documents_rels" USING btree ("audit_logs_id");
  CREATE INDEX "payload_preferences_key_idx" ON "payload_preferences" USING btree ("key");
  CREATE INDEX "payload_preferences_updated_at_idx" ON "payload_preferences" USING btree ("updated_at");
  CREATE INDEX "payload_preferences_created_at_idx" ON "payload_preferences" USING btree ("created_at");
  CREATE INDEX "payload_preferences_rels_order_idx" ON "payload_preferences_rels" USING btree ("order");
  CREATE INDEX "payload_preferences_rels_parent_idx" ON "payload_preferences_rels" USING btree ("parent_id");
  CREATE INDEX "payload_preferences_rels_path_idx" ON "payload_preferences_rels" USING btree ("path");
  CREATE INDEX "payload_preferences_rels_admins_id_idx" ON "payload_preferences_rels" USING btree ("admins_id");
  CREATE INDEX "payload_migrations_updated_at_idx" ON "payload_migrations" USING btree ("updated_at");
  CREATE INDEX "payload_migrations_created_at_idx" ON "payload_migrations" USING btree ("created_at");
  CREATE INDEX "payload_llm_instructions_entity_slug_idx" ON "payload_llm_instructions" USING btree ("entity_slug");
  CREATE INDEX "payload_llm_instructions_updated_at_idx" ON "payload_llm_instructions" USING btree ("updated_at");
  CREATE INDEX "payload_llm_instructions_created_at_idx" ON "payload_llm_instructions" USING btree ("created_at");
  CREATE INDEX "payload_llm_instructions_rels_order_idx" ON "payload_llm_instructions_rels" USING btree ("order");
  CREATE INDEX "payload_llm_instructions_rels_parent_idx" ON "payload_llm_instructions_rels" USING btree ("parent_id");
  CREATE INDEX "payload_llm_instructions_rels_path_idx" ON "payload_llm_instructions_rels" USING btree ("path");
  CREATE INDEX "payload_llm_instructions_rels_admins_id_idx" ON "payload_llm_instructions_rels" USING btree ("admins_id");
  CREATE INDEX "game_mechanics_safe_forfeits_order_idx" ON "game_mechanics_safe_forfeits" USING btree ("_order");
  CREATE INDEX "game_mechanics_safe_forfeits_parent_id_idx" ON "game_mechanics_safe_forfeits" USING btree ("_parent_id");
  CREATE INDEX "game_mechanics_rels_order_idx" ON "game_mechanics_rels" USING btree ("order");
  CREATE INDEX "game_mechanics_rels_parent_idx" ON "game_mechanics_rels" USING btree ("parent_id");
  CREATE INDEX "game_mechanics_rels_path_idx" ON "game_mechanics_rels" USING btree ("path");
  CREATE INDEX "game_mechanics_rels_admins_id_idx" ON "game_mechanics_rels" USING btree ("admins_id");
  CREATE INDEX "_game_mechanics_v_version_safe_forfeits_order_idx" ON "_game_mechanics_v_version_safe_forfeits" USING btree ("_order");
  CREATE INDEX "_game_mechanics_v_version_safe_forfeits_parent_id_idx" ON "_game_mechanics_v_version_safe_forfeits" USING btree ("_parent_id");
  CREATE INDEX "_game_mechanics_v_created_at_idx" ON "_game_mechanics_v" USING btree ("created_at");
  CREATE INDEX "_game_mechanics_v_updated_at_idx" ON "_game_mechanics_v" USING btree ("updated_at");
  CREATE INDEX "_game_mechanics_v_rels_order_idx" ON "_game_mechanics_v_rels" USING btree ("order");
  CREATE INDEX "_game_mechanics_v_rels_parent_idx" ON "_game_mechanics_v_rels" USING btree ("parent_id");
  CREATE INDEX "_game_mechanics_v_rels_path_idx" ON "_game_mechanics_v_rels" USING btree ("path");
  CREATE INDEX "_game_mechanics_v_rels_admins_id_idx" ON "_game_mechanics_v_rels" USING btree ("admins_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "admins_sessions" CASCADE;
  DROP TABLE "admins" CASCADE;
  DROP TABLE "admins_rels" CASCADE;
  DROP TABLE "media" CASCADE;
  DROP TABLE "media_rels" CASCADE;
  DROP TABLE "_media_v" CASCADE;
  DROP TABLE "_media_v_rels" CASCADE;
  DROP TABLE "folders" CASCADE;
  DROP TABLE "folders_rels" CASCADE;
  DROP TABLE "_folders_v" CASCADE;
  DROP TABLE "_folders_v_rels" CASCADE;
  DROP TABLE "tags" CASCADE;
  DROP TABLE "tags_rels" CASCADE;
  DROP TABLE "_tags_v" CASCADE;
  DROP TABLE "_tags_v_rels" CASCADE;
  DROP TABLE "prompts" CASCADE;
  DROP TABLE "prompts_rels" CASCADE;
  DROP TABLE "_prompts_v" CASCADE;
  DROP TABLE "_prompts_v_rels" CASCADE;
  DROP TABLE "stems_sample_words" CASCADE;
  DROP TABLE "stems" CASCADE;
  DROP TABLE "stems_rels" CASCADE;
  DROP TABLE "_stems_v_version_sample_words" CASCADE;
  DROP TABLE "_stems_v" CASCADE;
  DROP TABLE "_stems_v_rels" CASCADE;
  DROP TABLE "party_packs_decoy_options" CASCADE;
  DROP TABLE "party_packs_crossfire_pairs" CASCADE;
  DROP TABLE "party_packs" CASCADE;
  DROP TABLE "party_packs_rels" CASCADE;
  DROP TABLE "_party_packs_v_version_decoy_options" CASCADE;
  DROP TABLE "_party_packs_v_version_crossfire_pairs" CASCADE;
  DROP TABLE "_party_packs_v" CASCADE;
  DROP TABLE "_party_packs_v_rels" CASCADE;
  DROP TABLE "party_rooms" CASCADE;
  DROP TABLE "party_rooms_rels" CASCADE;
  DROP TABLE "_party_rooms_v" CASCADE;
  DROP TABLE "_party_rooms_v_rels" CASCADE;
  DROP TABLE "audit_logs" CASCADE;
  DROP TABLE "audit_logs_rels" CASCADE;
  DROP TABLE "_audit_logs_v" CASCADE;
  DROP TABLE "_audit_logs_v_rels" CASCADE;
  DROP TABLE "payload_kv" CASCADE;
  DROP TABLE "payload_locked_documents" CASCADE;
  DROP TABLE "payload_locked_documents_rels" CASCADE;
  DROP TABLE "payload_preferences" CASCADE;
  DROP TABLE "payload_preferences_rels" CASCADE;
  DROP TABLE "payload_migrations" CASCADE;
  DROP TABLE "payload_llm_instructions" CASCADE;
  DROP TABLE "payload_llm_instructions_rels" CASCADE;
  DROP TABLE "game_mechanics_safe_forfeits" CASCADE;
  DROP TABLE "game_mechanics" CASCADE;
  DROP TABLE "game_mechanics_rels" CASCADE;
  DROP TABLE "_game_mechanics_v_version_safe_forfeits" CASCADE;
  DROP TABLE "_game_mechanics_v" CASCADE;
  DROP TABLE "_game_mechanics_v_rels" CASCADE;
  DROP TYPE "public"."_locales";
  DROP TYPE "public"."enum_prompts_category";
  DROP TYPE "public"."enum_prompts_play_style";
  DROP TYPE "public"."enum_prompts_difficulty";
  DROP TYPE "public"."enum__prompts_v_version_category";
  DROP TYPE "public"."enum__prompts_v_version_play_style";
  DROP TYPE "public"."enum__prompts_v_version_difficulty";
  DROP TYPE "public"."enum_stems_tier";
  DROP TYPE "public"."enum_stems_difficulty";
  DROP TYPE "public"."enum__stems_v_version_tier";
  DROP TYPE "public"."enum__stems_v_version_difficulty";
  DROP TYPE "public"."enum_party_packs_game_mode";
  DROP TYPE "public"."enum_party_packs_difficulty";
  DROP TYPE "public"."enum__party_packs_v_version_game_mode";
  DROP TYPE "public"."enum__party_packs_v_version_difficulty";
  DROP TYPE "public"."enum_party_rooms_status";
  DROP TYPE "public"."enum_party_rooms_active_mode";
  DROP TYPE "public"."enum__party_rooms_v_version_status";
  DROP TYPE "public"."enum__party_rooms_v_version_active_mode";
  DROP TYPE "public"."enum_payload_llm_instructions_entity_type";
  DROP TYPE "public"."enum_game_mechanics_jury_consensus_mode";
  DROP TYPE "public"."enum__game_mechanics_v_version_jury_consensus_mode";`)
}
