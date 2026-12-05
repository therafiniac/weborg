# Changelog

All notable changes to Weborg. Versions follow
[Semantic Versioning](https://semver.org).

## 0.2.8

### Added

- Choose Glass, Solid, Outline, or Plain surfaces for supported widgets.
  Set a dashboard default or override it for an individual widget.
- Give Quick Links folders their own colours and optionally tint their tab
  panels. Choose a preset or pick a custom colour.
- Choose a lined grid or cards for the links inside each Quick Links tab
  panel.

### Changed

- Quick Links tabs wrap into connected rows above a shared panel.
- Quick Links uses the shared surface setting. Text, Greeting, and Clock
  stay unframed.

## 0.2.7

### Added

- Google Calendar supports multiple private iCal feeds in Month, Week, Day,
  and Agenda views. Choose each calendar's colour and visibility, resize the
  widget, or reset its display to defaults.
- Add a Weather widget for current conditions and a seven-day forecast. The
  separate Weather background follows the same city's conditions and daylight.
- One optional password protects hidden widget content. Carousel positions can
  remember their last widget.
- Quick Links shows previews in its icon library and supports uploading icons
  when creating or editing folders.

### Changed

- Connect Todoist or Habitica directly from the dashboard.
- Habitica shows the Dailies scheduled for today, including completed items.
  It remembers the last task tab and gives colour-coded scoring feedback.
- Custom text colours now offer hover colours and a reset option.

## 0.2.6

### Added

- Connect Todoist by signing in and approving access. Personal API tokens
  remain available in settings.
- Connect Habitica to check off Dailies and To-Dos or score Habits from
  the new tab.
- Show widgets one at a time with a carousel in any screen position.
  Each carousel holds up to five widgets, and all nine positions can use one.
- Adjust the size of each part of the clock and date independently.

### Changed

- Move Quick Links edit and delete controls clear of tile labels. The
  deletion confirmation uses a red Delete button.

## 0.2.5

### Added

- Edit and delete links and folders directly from Quick Links. The editor
  includes an icon picker, and deletion asks for confirmation.

### Fixed

- Quick Links popovers and drag previews now follow the light theme.

## 0.2.4

### Added

- Firefox: Weborg also offers to be your homepage. Firefox asks once
  whether to keep the change, and it can be undone in Settings → Home.

## 0.2.3

### Changed

- First build submitted to the public Firefox Add-ons store. No feature
  changes: built from the npm lockfile so Mozilla's reviewers can rebuild
  it exactly from the source code.

## 0.2.2

### Changed

- Softer, more natural shadows in both themes: link tiles, the Quick
  Links tabs panel, popovers and the Todoist view menu use faint layered
  shadows, tinted for light and dark.
- The tabs panel's shadow now falls only below it, so folder tabs and
  the open panel read as one shape.

## 0.2.1

### Changed

- Settings and the README show Ko-fi's official "Buy me a coffee"
  button. In the extension it is bundled, so settings still contact no
  other site.

## 0.2.0: first public release

Install locally from GitHub; see the README. Chrome Web Store and Firefox
Add-ons listings are coming soon.

### Added

- **Todoist widget:** connect with your API token; Todoist views (Inbox,
  Today, Next 7 days, Upcoming, projects, labels, custom filters) with
  Overdue sections; Quick Add with live syntax highlighting; full task
  form (description, labels, project, priority, due date); edit, complete
  and delete; task details in place; hide tasks with the eye button.
- **Light, dark and system themes**, with a switch in the bottom-right
  corner.
- **Dynamic backgrounds** with dark and light versions that follow the
  theme (16 presets, the new default), more colour and gradient presets,
  and separate images per theme.
- **Readable text everywhere:** text on the background turns white or
  dark based on the background's brightness.
- **Optional passwords** to unlock the page and to show hidden tasks
  (the Weborg password or a separate one).
- **About footer** in settings, with source code and Ko-fi links.
- New extension icon.

### Changed

- Stronger keyboard focus ring and a clearer open tab in Quick Links.
- A hint in the + popover that it also creates folders.

## 0.1.0

- Initial development build: clock, greeting, search, quick links,
  notes and text widgets; backgrounds; appearance settings; lock and
  hide widgets; backup and restore.
