CREATE TABLE "briefs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "briefs_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"brief_id" uuid NOT NULL,
	"source_id" uuid,
	"category" text NOT NULL,
	"status" text NOT NULL,
	"dimension" text NOT NULL,
	"label" text NOT NULL,
	"quote_start" integer,
	"quote_end" integer,
	"quote_text" text,
	"slot_id" text,
	"normalised" jsonb,
	"origin" text NOT NULL,
	"dismissed" boolean DEFAULT false NOT NULL,
	"position" integer NOT NULL,
	CONSTRAINT "items_status_check" CHECK ("items"."status" IN ('confirmed', 'unclear', 'missing')),
	CONSTRAINT "items_origin_check" CHECK ("items"."origin" IN ('rule', 'user')),
	CONSTRAINT "items_span_slot_check" CHECK ((
        ("items"."status" IN ('confirmed', 'unclear') AND "items"."source_id" IS NOT NULL AND "items"."quote_start" IS NOT NULL AND "items"."quote_end" IS NOT NULL AND "items"."quote_text" IS NOT NULL AND "items"."slot_id" IS NULL)
        OR
        ("items"."status" = 'missing' AND "items"."source_id" IS NULL AND "items"."quote_start" IS NULL AND "items"."quote_end" IS NULL AND "items"."quote_text" IS NULL AND "items"."slot_id" IS NOT NULL)
      ))
);
--> statement-breakpoint
CREATE TABLE "questions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"brief_id" uuid NOT NULL,
	"item_id" uuid,
	"dimension" text NOT NULL,
	"priority" integer NOT NULL,
	"text" text NOT NULL,
	"asked" boolean DEFAULT false NOT NULL,
	CONSTRAINT "questions_priority_check" CHECK ("questions"."priority" >= 1 AND "questions"."priority" <= 3)
);
--> statement-breakpoint
CREATE TABLE "sources" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"brief_id" uuid NOT NULL,
	"seq" integer NOT NULL,
	"kind" text NOT NULL,
	"text" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sources_kind_check" CHECK ("sources"."kind" IN ('request', 'reply'))
);
--> statement-breakpoint
CREATE TABLE "versions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"brief_id" uuid NOT NULL,
	"seq" integer NOT NULL,
	"snapshot" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "items" ADD CONSTRAINT "items_brief_id_briefs_id_fk" FOREIGN KEY ("brief_id") REFERENCES "public"."briefs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "items" ADD CONSTRAINT "items_source_id_sources_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."sources"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "questions" ADD CONSTRAINT "questions_brief_id_briefs_id_fk" FOREIGN KEY ("brief_id") REFERENCES "public"."briefs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "questions" ADD CONSTRAINT "questions_item_id_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."items"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sources" ADD CONSTRAINT "sources_brief_id_briefs_id_fk" FOREIGN KEY ("brief_id") REFERENCES "public"."briefs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "versions" ADD CONSTRAINT "versions_brief_id_briefs_id_fk" FOREIGN KEY ("brief_id") REFERENCES "public"."briefs"("id") ON DELETE cascade ON UPDATE no action;