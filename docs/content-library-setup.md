# Content library setup

The content library keeps original videos and photos in a private Cloudflare R2 bucket.

## 1. Run the database migrations

Run these in order, after deploying the code:

1. `supabase/migrations/20261231180000_security_lockdown.sql` (from the security fix)
2. `supabase/migrations/20261231200000_content_media.sql`

## 2. Create the bucket

1. In the Cloudflare dashboard, open R2 and create a bucket, for example `sob-content`.
2. Leave public access off.

## 3. Let the browser upload to it

In the bucket's settings, add this CORS policy. Replace the first origin with the address your team uses.

```json
[
  {
    "AllowedOrigins": ["https://seaofblue.app", "http://localhost:3000"],
    "AllowedMethods": ["PUT", "GET"],
    "AllowedHeaders": ["content-type"],
    "MaxAgeSeconds": 3600
  }
]
```

## 4. Create a key for the app

In R2, create an API token with **Object Read & Write** access to this bucket only.
Add these to the Vercel project's environment variables, then redeploy:

| Variable | Value |
| --- | --- |
| `R2_ACCOUNT_ID` | Your Cloudflare account id |
| `R2_ACCESS_KEY_ID` | Access key id from the token |
| `R2_SECRET_ACCESS_KEY` | Secret access key from the token |
| `R2_BUCKET` | The bucket name |

Until these are set, uploads answer "File storage is not set up yet".

## 5. Check it on a phone

1. Upload a large video from the Files app.
2. Turn on airplane mode part way through, then turn it off. The upload should continue.
3. Close the page part way through, open it again and choose the same file. It should say "Resuming".
4. Download the finished file and compare it with the one on the phone.

## What protects the originals

- Every upload gets its own new storage path, chosen by the server.
- Browsers only receive one-hour links to send one numbered part, or to read a finished file.
  A part link stops working when its upload is finished.
- The database refuses changes to a finished file's record.
- Anyone holding the R2 key or the Cloudflare login can still delete or replace files.
  An R2 bucket lock rule on the `originals/` prefix blocks that for the period you choose,
  and also blocks admin deletion during that period.

## Who can do what

| Role | Upload | See |
| --- | --- | --- |
| Admin, sales | Any file | Everything |
| Cleaner | Only to jobs they are assigned to | Their own uploads |
