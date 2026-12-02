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
