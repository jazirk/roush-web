ALTER TABLE "banners" ADD COLUMN "cta2_en" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "banners" ADD COLUMN "cta2_ar" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "banners" ADD COLUMN "link2" text DEFAULT '' NOT NULL;--> statement-breakpoint
-- The "Trade in & save" button used to be built into every hero slide.
-- Keep it on existing slides so the homepage looks the same; admins can now edit or remove it.
UPDATE "banners" SET "cta2_en" = 'Trade in & save', "cta2_ar" = 'استبدل ووفّر', "link2" = '/#services' WHERE "slot" = 'hero';
