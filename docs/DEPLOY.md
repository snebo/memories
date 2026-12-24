# Deploying the demo

The app and Redis run on Render; the database and file storage on Supabase.
Both have free plans. No model API key is needed.

## 1. Supabase

1. Create a project and note its region.
2. **Storage:** create a private bucket named `memories`.
3. **Storage settings:** enable the S3 connection, then create an access key.
   Note the endpoint, region, access key ID and secret.
4. **Connect:** copy the **session pooler** connection string (port 5432) and
   put your database password in it. The direct connection is IPv6 only.

## 2. Render

Redis is a Key Value instance. Render allows one free instance per workspace,
so the blueprint does not create it. Use the one you have, or create one, in the
same region as the web service. Copy its **internal** URL. Set its eviction
policy to `noeviction` if nothing else using it relies on eviction.

New → Blueprint → pick this repository. When asked, enter the values below. If
the service already exists, add them on its Environment page instead.

| Variable | Value |
|---|---|
| `REDIS_URL` | the Key Value internal URL |
| `DATABASE_URL` | the session pooler string |
| `MINIO_ENDPOINT` | the S3 endpoint |
| `MINIO_REGION` | the project region |
| `MINIO_ACCESS_KEY` | the access key ID |
| `MINIO_SECRET_KEY` | the secret |

The API docs are then at `https://<your-service>.onrender.com/api`.

## Free plan limits

- Render sleeps the service after 15 minutes without traffic, so the first
  request afterwards is slow.
- Free Render Redis is not saved to disk. A transcript queued during a restart
  stays `pending` until it is submitted again.
- Supabase pauses a free project after about a week of low activity. Resume it
  from the dashboard before showing the demo.
