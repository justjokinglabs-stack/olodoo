import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_admins_roles" AS ENUM('admin', 'editor', 'operator');
  CREATE TABLE "admins_roles" (
  	"order" integer NOT NULL,
  	"parent_id" uuid NOT NULL,
  	"value" "enum_admins_roles",
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL
  );
  
  ALTER TABLE "audit_logs" ADD COLUMN "actor_id" uuid;
  ALTER TABLE "audit_logs" ADD COLUMN "actor_email" varchar;
  ALTER TABLE "_audit_logs_v" ADD COLUMN "version_actor_id" uuid;
  ALTER TABLE "_audit_logs_v" ADD COLUMN "version_actor_email" varchar;
  ALTER TABLE "admins_roles" ADD CONSTRAINT "admins_roles_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "admins_roles_order_idx" ON "admins_roles" USING btree ("order");
  CREATE INDEX "admins_roles_parent_idx" ON "admins_roles" USING btree ("parent_id");
  ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_id_admins_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."admins"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_audit_logs_v" ADD CONSTRAINT "_audit_logs_v_version_actor_id_admins_id_fk" FOREIGN KEY ("version_actor_id") REFERENCES "public"."admins"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "audit_logs_actor_idx" ON "audit_logs" USING btree ("actor_id");
  CREATE INDEX "_audit_logs_v_version_version_actor_idx" ON "_audit_logs_v" USING btree ("version_actor_id");`)

  // P2.09: audit entries are append-only, even for code that skips Payload.
  // shortcut: the app's database role owns the table and could drop the trigger; a separate role would close that (phase 3).
  await db.execute(sql`
  CREATE FUNCTION "reject_audit_change"() RETURNS trigger LANGUAGE plpgsql AS $$
  BEGIN
    -- Deleting an admin nulls actor_id through its foreign key (ON DELETE SET NULL); actor_email still names them.
    IF TG_OP = 'UPDATE' AND NEW.actor_id IS NULL
       AND to_jsonb(NEW) - 'actor_id' = to_jsonb(OLD) - 'actor_id' THEN
      RETURN NEW;
    END IF;
    RAISE EXCEPTION 'audit_logs is append-only: % is not allowed', TG_OP;
  END
  $$;
  CREATE TRIGGER "audit_logs_append_only" BEFORE UPDATE OR DELETE ON "audit_logs"
    FOR EACH ROW EXECUTE FUNCTION "reject_audit_change"();
  CREATE TRIGGER "audit_logs_no_truncate" BEFORE TRUNCATE ON "audit_logs"
    FOR EACH STATEMENT EXECUTE FUNCTION "reject_audit_change"();`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  DROP TRIGGER "audit_logs_no_truncate" ON "audit_logs";
  DROP TRIGGER "audit_logs_append_only" ON "audit_logs";
  DROP FUNCTION "reject_audit_change"();`)
  await db.execute(sql`
   ALTER TABLE "admins_roles" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "admins_roles" CASCADE;
  ALTER TABLE "audit_logs" DROP CONSTRAINT "audit_logs_actor_id_admins_id_fk";
  
  ALTER TABLE "_audit_logs_v" DROP CONSTRAINT "_audit_logs_v_version_actor_id_admins_id_fk";
  
  DROP INDEX "audit_logs_actor_idx";
  DROP INDEX "_audit_logs_v_version_version_actor_idx";
  ALTER TABLE "audit_logs" DROP COLUMN "actor_id";
  ALTER TABLE "audit_logs" DROP COLUMN "actor_email";
  ALTER TABLE "_audit_logs_v" DROP COLUMN "version_actor_id";
  ALTER TABLE "_audit_logs_v" DROP COLUMN "version_actor_email";
  DROP TYPE "public"."enum_admins_roles";`)
}
