# Firefox Add-ons (AMO) listing

Copy for the AMO submission form. Keep in sync with the README.

## Files

- **Add-on:** `.output/weborg-<version>-firefox.zip` (`npm run zip:firefox`)
- **Source code:** `.output/weborg-<version>-sources.zip` (same command).
  Required because the code is bundled.
- **Platforms:** Firefox (desktop) only. Firefox for Android cannot replace
  the new tab page.

## Listing

**Name:** Weborg

**Summary** (max 250 characters):

> A calm, customisable new tab page: widgets, quick links with folders and
> tabs, Todoist tasks, light and dark themes, and backgrounds that follow
> the theme. Free, open source, no tracking.

**Description:**

> Weborg turns your new tab into a calm, organised start page that you set
> up without writing code.
>
> • Widgets you place anywhere: clock, greeting, search, quick links,
> notes, text, Todoist, Habitica, Google Calendar and Weather
> • Stack widgets or switch between them with a carousel at any position
> • Quick links as tiles or plain links, with folders, tabs, drag to
> reorder and number keys 1–9
> • Todoist: sign in to see, add, edit, complete and delete tasks, with Todoist's
> views (Inbox, Today, Next 7 days, Upcoming, projects, labels) and Quick
> Add syntax
> • Habitica: see today's Dailies, check off To-Dos and score Habits
> • Google Calendar: see events from multiple private iCal feeds
> • Weather: check a seven-day forecast or use a background that follows the weather
> • Light, dark or system theme, with a one-click switch
> • Dynamic backgrounds that change with the theme, plus colours, gradients
> or your own images (one per theme if you like)
> • Text that stays readable on any background
> • Privacy tools: hide widgets or tasks, lock the page, optional password
> • Fonts, sizes, colours and spacing, globally or per widget
> • Backup and restore your settings
>
> Privacy: Weborg has no account system or analytics.
> Weborg only contacts another site for features you turn on: your search
> engine when you search, website icons (optional, off by default) and
> Todoist, Habitica, Google Calendar or Open-Meteo when you set up the corresponding feature.
>
> Open source (MIT): https://github.com/therafiniac/weborg

**Categories:** Tabs; Appearance

**Tags:** new tab, start page, dashboard, todoist, productivity

**Homepage:** https://github.com/therafiniac/weborg

**Support site:** https://github.com/therafiniac/weborg/issues

**Licence:** MIT

**Contributions URL:** https://ko-fi.com/Q3C02B5R99

## Privacy policy

> Weborg does not collect, sell or share personal data, and has no
> servers of its own.
>
> Your settings, notes, links and images are stored only in your browser.
> Settings may sync between your own browsers through Firefox Sync if you
> use it; images, passwords and the Todoist and Habitica credentials never sync.
>
> Weborg sends data to other services only for features you choose:
>
> - Search: your search goes to the search engine you picked, when you
>   search.
> - Website icons (off by default): each quick link's domain is sent to
>   icons.duckduckgo.com to fetch its icon.
> - Todoist: sign-in opens app.todoist.com. Authorization, tokens and
>   task data are exchanged with api.todoist.com after you choose to connect.
>   You can also connect with a personal API token.
> - Habitica: after you choose to connect, your User ID, API token and
>   task actions are sent to habitica.com.
> - Google Calendar: Weborg fetches events directly from the private iCal links
>   you add. Links and cached events stay on the device and are excluded from backups.
> - Weather: Open-Meteo receives your city search and the chosen city's
>   coordinates. Weborg stores the city and cached forecast locally.
>
> Optional passwords are stored only as salted one-way hashes on your
> device. Removing the extension deletes all of its data.
>
> Questions: https://github.com/therafiniac/weborg/issues

## Notes to reviewer

> Build: Node.js 20+ (tested with Node 24, npm 11). In the source folder
> run `npm ci`, then `npm run zip:firefox`. The add-on is written to
> `.output/weborg-<version>-firefox.zip`; `.output/firefox-mv3/` holds the
> unpacked build, identical to the uploaded add-on.
>
> - The two innerHTML warnings come from React DOM (bundled); Weborg's
>   own code does not use innerHTML or dangerouslySetInnerHTML.
> - The Firefox for Android warning does not apply: the add-on is
>   submitted for desktop Firefox only (Android cannot override the new
>   tab page).
> - No remote code: everything is bundled.
> - `chrome_settings_overrides.homepage` offers the bundled new tab page as
>   the homepage; Firefox asks the user once and it can be undone in
>   Settings → Home.
> - `identity` opens Todoist's authorization page when the user clicks
>   **Connect Todoist**. They can sign in and grant access or use a
>   personal API token through the secondary option.
> - Access to api.todoist.com and habitica.com is optional. The applicable
>   host permission and `authenticationInfo` consent are requested when
>   the user connects each widget. Habitica requires the test account's
>   User ID and API token from its settings.
> - Google Calendar requests optional access when you add a private Google
>   iCal link. It reads events and does not modify the calendar.
> - The Weather widget and Weather background share one forecast. Searching for
>   a city requests optional Open-Meteo access and Firefox's `locationInfo`
>   consent. Weborg uses the chosen city without requesting device location.
> - Optional passwords use PBKDF2-SHA256 (600,000 iterations) via Web
>   Crypto, stored locally.
