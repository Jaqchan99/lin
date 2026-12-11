# LIN Supabase foundation

This folder contains the first Supabase migration for the LIN Cocktail Archive.

## Apply the migration

Run `supabase/migrations/202611300001_initial_schema.sql` through the Supabase SQL editor or the Supabase CLI migration workflow.

The migration creates:

- `owner_settings`
- `cocktails`
- `cocktail_ingredients`
- `cocktail_artworks`
- `cocktail_publications`
- `cocktail-images` public Storage bucket
- RLS policies for public published reads and the single authenticated owner

## Bind LIN's Auth user

Create LIN's Auth user first, then insert exactly one owner row using the user's UUID:

```sql
insert into public.owner_settings (owner_user_id)
values ('REPLACE_WITH_LIN_AUTH_USER_UUID');
```

This insert should be performed from the Supabase dashboard or a service-role migration. There is intentionally no public insert policy for `owner_settings`.

## Storage paths

Both original photos and watercolor artwork use the public `cocktail-images` bucket:

```text
{cocktail_id}/original/{filename}
{cocktail_id}/watercolor/{filename}
```

The database stores the path in `cocktail_artworks.storage_path`. Public visibility is intentional: a published cocktail may expose both its watercolor and its original photo.

Watercolor artwork is generated server-side through Alibaba Cloud Bailian's DashScope multimodal-generation endpoint. The browser uploads only the original photo and never receives the model secret. Configure `ALIYUN_API_KEY` and `ALIYUN_IMAGE_MODEL` in `.env.local` for local work and as Fly secrets for production. The endpoint defaults to Beijing's `qianwenaiapi.com` route; set `ALIYUN_IMAGE_API_URL` only if your workspace uses a different official endpoint. To test one image locally, run `node --env-file=.env.local scripts/test-aliyun-image-generation.mjs <photo.jpg>`; the script reduces the input to 1100px on its longest edge and requests one 1024×1280 image.

## Seed the existing prototype data

After applying the migration, run the seed script from the repository root with a server-only Supabase secret key:

```powershell
$env:SUPABASE_SECRET_KEY = 'your-server-only-secret-key'
bun scripts/seed-supabase.mjs
```

The script is idempotent by slug and uploads the six existing files from `public/art/` without replacing or deleting them in the repository.
