import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "match_summaries" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"mode" varchar NOT NULL,
  	"player_count" numeric NOT NULL,
  	"rounds" numeric NOT NULL,
  	"winner_name" varchar,
  	"started_at" timestamp(3) with time zone,
  	"ended_at" timestamp(3) with time zone NOT NULL,
  	"engine_version" numeric NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "match_summaries_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" uuid
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "match_summaries_id" uuid;
  ALTER TABLE "match_summaries_rels" ADD CONSTRAINT "match_summaries_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."match_summaries"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "match_summaries_rels" ADD CONSTRAINT "match_summaries_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "match_summaries_mode_idx" ON "match_summaries" USING btree ("mode");
  CREATE INDEX "match_summaries_ended_at_idx" ON "match_summaries" USING btree ("ended_at");
  CREATE INDEX "match_summaries_updated_at_idx" ON "match_summaries" USING btree ("updated_at");
  CREATE INDEX "match_summaries_created_at_idx" ON "match_summaries" USING btree ("created_at");
  CREATE INDEX "match_summaries_rels_order_idx" ON "match_summaries_rels" USING btree ("order");
  CREATE INDEX "match_summaries_rels_parent_idx" ON "match_summaries_rels" USING btree ("parent_id");
  CREATE INDEX "match_summaries_rels_path_idx" ON "match_summaries_rels" USING btree ("path");
  CREATE INDEX "match_summaries_rels_admins_id_idx" ON "match_summaries_rels" USING btree ("admins_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_match_summaries_fk" FOREIGN KEY ("match_summaries_id") REFERENCES "public"."match_summaries"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_match_summaries_id_idx" ON "payload_locked_documents_rels" USING btree ("match_summaries_id");`)

  // P2.10: rooms live outside Payload. Each write is one SQL statement, so the version compare-and-set is atomic (D-009).
  await db.execute(sql`
  CREATE TABLE "live_rooms" (
    "code" text PRIMARY KEY,
    "version" integer NOT NULL,
    "status" text NOT NULL,
    "state" jsonb NOT NULL,
    "expires_at" timestamptz NOT NULL,
    "created_at" timestamptz NOT NULL DEFAULT now(),
    "updated_at" timestamptz NOT NULL DEFAULT now()
  );
  CREATE INDEX "live_rooms_expires_at_idx" ON "live_rooms" USING btree ("expires_at");
  CREATE TABLE "room_presence" (
    "code" text NOT NULL REFERENCES "live_rooms"("code") ON DELETE CASCADE,
    "seat_id" text NOT NULL,
    "last_seen_at" timestamptz NOT NULL,
    PRIMARY KEY ("code", "seat_id")
  );`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  DROP TABLE "room_presence";
  DROP TABLE "live_rooms";`)
  await db.execute(sql`
   ALTER TABLE "match_summaries" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "match_summaries_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "match_summaries" CASCADE;
  DROP TABLE "match_summaries_rels" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_match_summaries_fk";
  
  DROP INDEX "payload_locked_documents_rels_match_summaries_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "match_summaries_id";`)
}
