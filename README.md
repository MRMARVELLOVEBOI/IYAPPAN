# Iyappan A — Game Art, VFX & Tools Portfolio

A responsive portfolio website built with HTML, CSS and vanilla JavaScript. It has no package install or build step.

The visual system uses a dark editorial palette, warm red accents, large display typography and artwork-first project cards. Design guidance is documented in `design-system/iyappan-portfolio/MASTER.md`.

## Run it

Double-click `start-portfolio.cmd` on Windows to open a local preview with the playable YouTube embed enabled. Opening `index.html` directly shows a link to the playlist instead of the embedded player. The site can also be uploaded to any static web host.

## Site sections

- **Selected work** — environment art, creature lookdev, matchmove, hard-surface assets, motion graphics, Node Engine and Cyber Convert.
- **Art gallery** — five Jujutsu Kaisen vector-art pieces linked to ArtStation, with locally stored thumbnails.
- **Showreel** — an embedded YouTube playlist and external playlist link.
- **Profile, expertise, journey, services and contact** — editable portfolio details.

Project and gallery cards link to their associated ArtStation or GitHub pages. The footer copyright reads “Copyright © 2026 MR MARVL LOVE BOI.”

## Update the content

- Edit `portfolio.js` to change the bio, skills, tools, project cards and links, gallery entries, credits, experience, education, services and contact details.
- Each project entry can include `number`, `title`, `type`, `description`, `image`, `alt`, `link` and `tags`.
- Gallery entries include `name`, `url`, `image` and `alt`.
- Replace images in `assets/` and update the matching `image` paths and `alt` descriptions in `portfolio.js`.
- The embedded YouTube playlist is in the `showreel` section of `index.html`.
- The header, footer and splash brand image is `assets/neon-star-graffiti-logo.png`; the profile portrait is `assets/iyappan-portrait.jpg`.
- Update the page title, summary and copyright in `index.html` when preparing a new publication.

## Files

- `index.html` — page structure, navigation, showreel and footer
- `styles.css` — visual design, responsive layout, gallery and reduced-motion support
- `portfolio.js` — editable portfolio and gallery content
- `app.js` — content rendering, mobile navigation, reveal/loading animations, desktop cursor effect and opt-in interface sounds
- `assets/` — portrait, project screenshots and artwork thumbnails
- `start-portfolio.cmd`, `start-portfolio.ps1` — local preview launchers
