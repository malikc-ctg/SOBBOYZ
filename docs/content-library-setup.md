# Content library setup

The content library keeps original videos and photos in a private Cloudflare R2 bucket, and posts through Zernio to
Instagram, Facebook, TikTok and YouTube. In the app it is the workspace **Content Studio**.

Do the steps in this order. The Overview screen of Content Studio shows admins which connections are still missing.

## 1. Settings in Vercel

Add these under Settings > Environment Variables, for Production. Changes apply to the next deployment, so do this before
step 2, or redeploy afterwards.

| Variable | Value |
| --- | --- |
| `R2_ACCOUNT_ID` | The Cloudflare account id |
| `R2_BUCKET` | `sob-content` |
| `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` | From an R2 API token with **Object Read & Write** on this bucket only |
| `ZERNIO_API_KEY` | From the Zernio dashboard |
| `CRON_SECRET` | Any long random text. Vercel sends it with the daily check |
| `RESEND_API_KEY` | Sends the emails about failed posts. Already there if the app sends other emails |
| `NEXT_PUBLIC_APP_URL` | The address of the app. Zernio reports to it, and emails link to it |

Without the R2 settings uploads answer "File storage is not set up yet". Without the Zernio key posts can be written, but
not approved.

## 2. Deploy, then run the database migrations

In this order:

1. `supabase/migrations/20261231180000_security_lockdown.sql`, from the security fix. Read its header first: it lists who
   loses access to the sales screens, and how to give sales staff the `sales` role.
2. `supabase/migrations/20261231200000_content_media.sql`
3. `supabase/migrations/20270102010000_content_library.sql`

## 3. Turn on live updates

Open Content Studio > Overview as an admin and press **Turn on** beside "Live updates from Zernio". The app then hears
within seconds when a post went out or failed. Without it, the app checks when someone opens it, and once a day.

The first check brings in the last year of posts and their numbers, also those made directly in Zernio or on a platform.

## 4. Check it

1. Upload a large video from the Files app of an iPhone. Turn on airplane mode part way through, then turn it off. The
   upload should continue.
2. Close the page part way through, open it again and choose the same file. It should say "Resuming".
3. Download the finished file and compare it with the one on the phone.
4. Write a post, schedule it for tomorrow, approve it, and look for it in Zernio. Take it back, and it is gone there.

## The bucket

`sob-content` exists, is private, and allows uploads from the app's address. To make another one: create a bucket in R2,
leave public access off, and add this CORS policy with the addresses your team uses.

```json
[
  {
    "AllowedOrigins": ["https://seaofblue.app", "https://www.seaofblue.app"],
    "AllowedMethods": ["PUT", "GET"],
    "AllowedHeaders": ["content-type"],
    "MaxAgeSeconds": 3600
  }
]
```

## How posting works

- A post is a draft until an admin approves it. Only the approval sends it to Zernio, and only the version on screen.
- Each approval has its own key, which Zernio stores with the post. Before every attempt the app asks Zernio whether that
  key already exists, so a lost connection cannot post twice.
- Only an admin's approval counts, and every edit needs a new one. The database checks this itself. The approval window
  shows the files that go out, not their previews.
- Every job starts without permission for marketing. Footage of a job can only go out after an admin recorded that the
  client agreed. The database checks it when a post is approved, right before it is sent, and when it is tried again.
- Withdrawing a permission takes back every post that has not gone out. If Zernio cannot be reached at that moment, the
  app names those posts and tries again at its next check: when someone opens Content Studio, when Zernio reports
  anything, and once a day. A post that is due before that still goes out, so delete the named posts in Zernio yourself.
- A scheduled post can be taken back until 2 minutes before its time, or 20 minutes when YouTube is included, because
  YouTube gets its file early.
- Posts made directly in Zernio appear in the calendar. They skip the approval, and are changed in Zernio.
- Admins get one email when a post fails. "Try again" only repeats the platforms that failed, at most once every two
  minutes.

## What protects the originals

- Every upload gets its own new storage path, chosen by the server.
- Browsers only receive one-hour links to send one numbered part, or to read a finished file.
  A part link stops working when its upload is finished.
- The database refuses changes to a finished file's record.
- Anyone holding the R2 key or the Cloudflare login can still delete or replace files.
  An R2 bucket lock rule on the `originals/` prefix blocks that for the period you choose,
  and also blocks admin deletion during that period.

## Who can do what

| Role | Files | Posts |
| --- | --- | --- |
| Admin | Upload, see and delete everything, record client permission | Write, approve, take back |
| Sales | Upload, see everything, correct their own uploads | See the calendar, posts and numbers |
| Cleaner | Upload to jobs they are assigned to, see their own uploads | Nothing |
