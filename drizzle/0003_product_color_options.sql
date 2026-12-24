ALTER TABLE "products" ADD COLUMN "color_options" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
-- Turn the existing colour names into colour options (no swatch or photos yet), so nothing is lost.
UPDATE "products" SET "color_options" = coalesce((
  SELECT jsonb_agg(jsonb_build_object(
    'id', coalesce(nullif(trim(both '-' from lower(regexp_replace(c, '[^a-zA-Z0-9]+', '-', 'g'))), ''), 'colour') || '-' || ord,
    'nameEn', c, 'nameAr', '', 'hex', '', 'available', true, 'images', '[]'::jsonb) ORDER BY ord)
  FROM jsonb_array_elements_text("colors") WITH ORDINALITY AS t(c, ord)
), '[]'::jsonb);
