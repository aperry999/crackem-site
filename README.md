# crackem.us placeholder

Static pages served at crackem.us while the full site is rebuilt. No build step: Vercel serves them as-is (Framework preset: Other). `vercel.json` turns on clean URLs, so `removedata.html` is served at `/removedata`.

The checkup button links to https://checkup.crackem.us/?src=site so signups from here are tagged "site".

## Privacy policy (`/reviox_privacy_policy`)

Copied word for word from the old WordPress page (last updated November 01, 2021). Keep this URL as is: the app store listings link to it. `/privacy` and the old trailing-slash URL redirect here. Section 13's request link now points to `/removedata`.

## Data removal form (`/removedata`)

Keep this URL as is. Google Play's listing points to it for account deletion requests.

How it works:

1. A user enters their account email and presses Send. `api/removedata.js` emails that address a confirmation link (good for 24 hours). Nothing goes to support yet.
2. The user opens the link and presses "Confirm removal". `api/removedata-confirm.js` checks the link and emails the request to support, with reply-to set to the user's address.

The link is signed, so nothing is stored. Spam protection is a hidden honeypot field, plus Cloudflare Turnstile once its keys are set.

## Breweries page (`/breweries`)

What the new version does for breweries, with an early access signup form. `api/brewery-early-access.js` adds signups to the MailerLite group "Brewery early access" (brewery goes in `company`, plus `city`, `slow_night` and `signup_source`). If `MAILERLITE_API_KEY` is missing or MailerLite is down, the signup is emailed to `FEEDBACK_EMAIL` so it isn't lost. Same hidden honeypot field as the other forms. The page doesn't give a launch date or pricing on purpose.

## Brewery feature feedback (`/preview`)

A page for brewery owners showing five features in development, each with a slot for a short vertical video and three reaction buttons. It isn't linked from the site and tells search engines not to index it; send the link directly.

When an owner presses "Send my feedback", `api/brewery-feedback.js` emails their answers to `FEEDBACK_EMAIL` (defaults to `aperry@crackem.beer`). If they left an email address, replying to that message goes to them. It uses the same SendGrid settings as the data removal form, plus the same hidden honeypot field.

To add a video, put the .mp4 in the repo (for example `videos/last-call.mp4`) and set that feature's `video` field near the top of the script in `preview.html` to `"/videos/last-call.mp4"`.

## Liebation feedback (`/liebation`)

A one-feature page for brewery owners about Liebation (formerly Don't Crack; `/dont-crack` redirects here), the slow-night bluffing game. It has a vertical 9:16 video slot, how the game plays, what it does for the brewery, and three quick questions (would you host, slowest nights, do you run trivia now). No pricing on the page. Not linked from the site and set to noindex.

Submissions go through `api/liebation-feedback.js` to `FEEDBACK_EMAIL`, same setup as `/preview`. To add the video, upload it to `videos/` and set `VIDEO_SRC` near the bottom of `liebation.html`. It's currently `"/videos/liebation.mp4"`.

## Liebation pilot signups (`/liebation/pilot`)

Signup page for Toll Road regulars, reached by the QR code at the bar (`/liebation/pilot?src=tollroad`). Any capitalization and a trailing slash work (rewrites in `vercel.json`). The form calls the Supabase RPC `dc_pilot_signup` directly with the publishable key; the table, validation, rate limit, honeypot and confirmation email live in the database (crackem-v2 migration `20270121000000_dc_pilot_signups.sql`).

- `liebation-pilot.html`: the page. Set `VIDEO_SRC` near the bottom to show the 90-second video; empty or missing file hides the section.
- `liebation-unsubscribe.html` at `/liebation/unsubscribe?t=…`: the link in the confirmation email.
- `liebation-admin.html` at `/liebation/admin`: sign in with an admin email code, see counts and signups, download CSV.
- `fonts/`: Space Grotesk 400/700 (SIL Open Font License). `liebation-assets/`: logo and the og:image.

## Liebation tester setup (`/liebation/test`)

Install instructions for testers, iPhone and Android, on one page. Not linked from the site and set to noindex. It puts the visitor's own phone first. Any capitalization and a trailing slash work (rewrites in `vercel.json`).

The links live near the bottom of `liebation-test.html`:

- `TESTFLIGHT_URL`: the public TestFlight link. While it's empty, the iPhone section says the link isn't open yet.
- `ANDROID_APK_URL`: the "Crackem (test)" APK from the EAS preview build. Swap it when there's a newer build.
- `PLAY_TEST_URL`: optional Play internal-testing "Join on the web" link. Empty hides it.

### Environment variables (Vercel → Project → Settings → Environment Variables)

| Name | Required | Value |
| --- | --- | --- |
| `SENDGRID_API_KEY` | yes | SendGrid API key with Mail Send permission |
| `FROM_EMAIL` | yes | A sender verified in SendGrid, e.g. `noreply@crackem.beer` |
| `REMOVEDATA_SECRET` | yes | Any random string of 32+ characters (signs the confirmation links) |
| `SUPPORT_EMAIL` | no | Where confirmed requests go. Defaults to `support@crackem.beer` |
| `FEEDBACK_EMAIL` | no | Where `/preview` and `/liebation` feedback goes. Defaults to `aperry@crackem.beer` |
| `MAILERLITE_API_KEY` | for `/breweries` | MailerLite API token. Without it, early access signups arrive by email instead |
| `SITE_URL` | no | e.g. `https://crackem.us`. Defaults to the host the request came in on |
| `TURNSTILE_SECRET_KEY` | no | Cloudflare Turnstile secret. When set, also put the site key in `TURNSTILE_SITE_KEY` near the bottom of `removedata.html` |

Generate a secret with: `openssl rand -hex 32`
