MAYOR METER - how this site works
=================================
Files
  index.html        the page (no build step)
  tracker-data.js   ALL the content: promises, log, coalition names
  api/news.js       free Vercel function: automatic headlines (Google News RSS)
  games.html        the political IQ test
  photos/           your photos (see photos/README.txt)

What updates by itself
  - Day number, "next deadline", "past due" flags, card order
  - "Today" row at the top of the Daily log
  - Latest headlines (cached 15 min). Unverified, not scored.
  - A warning appears if the promises were last checked 2+ days ago.

What needs you (about 5 minutes a day)
  Open tracker-data.js and, when a dated public source shows something:
  1. add an entry at the top of "log"
  2. change a promise's "status" (waiting/started/delivered/missed), add to its
     "evidence", and refresh its "sofar" line
  3. set "checked" to today's date (YYYY-MM-DD)
  Then upload the file to Vercel (drag the folder into the project, or push to Git).

Coalition names
  Under "coalition" in tracker-data.js. Names marked "check": true show
  "Not yet confirmed by a source". Fix the name and set "check" to false.
  The "key" is the photo file name.

"Update me" alerts (free web push)
  - The red UPDATE ME buttons sign a phone or computer up for alerts.
    Android/desktop: one tap. iPhone: the button explains how to add the site
    to the Home Screen first (Apple only allows alerts from Home Screen apps).
  - Sign-ups are kept in the private Vercel Blob store "mayormeter-alerts".
  - api/notify.js runs every evening (cron in vercel.json, 21:20-22:20 SAST),
    after the daily update. If the top Daily log entry is new and has sources,
    every subscriber gets one alert with its summary. Nothing new = no alert.
  - Alerts only really go out when the Vercel env var ALERTS_LIVE is "yes".
    Without it the cron only logs what it would have sent.
  - Files: sw.js, manifest.webmanifest, icons/, lib/alerts.js, api/subscribe.js,
    api/notify.js, vercel.json, package.json.
