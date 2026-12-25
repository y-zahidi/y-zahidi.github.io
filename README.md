# Yassir Zahidi — Personal Portfolio

> Source for [y-zahidi.github.io](https://y-zahidi.github.io), a single-page portfolio for security engineering, data systems, backend work, and practical product design.

![Portfolio source](https://img.shields.io/badge/status-live-ffb627?labelColor=0b1c30)
![Hosting](https://img.shields.io/badge/hosting-GitHub_Pages-ffb627?labelColor=0b1c30)
![Build](https://img.shields.io/badge/build-no_framework-ffb627?labelColor=0b1c30)

## Purpose

The site is the narrative layer above the GitHub portfolio. It introduces the person behind the projects, explains the working method, surfaces selected evidence, and gives visitors a direct path to the relevant case studies and professional contact points.

The public story is intentionally broader than a single job title: it connects security validation, detection engineering, databases, backend systems, Linux operations, data analysis, and practical product work.

## Design and implementation

- Semantic HTML, CSS, and vanilla JavaScript with no build step.
- Lantern globe (`assets/wall.js`): the world as a pierced brass lantern on canvas, with a moving dotted map below it, in a night and a plaster theme.
- Live feed (`assets/live.js`): blocklisted addresses from [IPsum](https://github.com/stamparm/ipsum), attacked services from the [SANS Internet Storm Center](https://isc.sans.edu/) (CC BY-NC-SA 4.0), and countries from [country.is](https://country.is/). A saved copy is shown when they are out of reach.
- Country outlines from Natural Earth (public domain).
- Responsive layout, readable contrast in both themes, a still version for reduced motion, and a print style.
- Schema.org JSON-LD for `Person` and `WebSite` entities.
- Open Graph and Twitter card metadata with a 1200×630 social image.
- Self-hosted avatar and local portfolio assets where appropriate.
- `humans.txt`, `sitemap.xml`, `robots.txt`, `404.html`, and `.well-known/security.txt`.
- Reem Kufi, Inter, and JetBrains Mono typography with preconnected font delivery.

## Information architecture

```text
Identity and thesis
        │
        ▼
Selected evidence and project case studies
        │
        ▼
Technical interests and working method
        │
        ▼
Resume, GitHub, and professional contact
```

The page is designed to make the first screen useful, keep the evidence scannable, and give deeper readers a clear route to project details without overwhelming them with every repository.

## Structure

```text
.
├── index.html
├── 404.html
├── humans.txt
├── robots.txt
├── sitemap.xml
├── .well-known/security.txt
└── assets/
    ├── style.css
    ├── main.js
    ├── wall.js
    ├── live.js
    ├── countries.js
    ├── names.js
    ├── favicon.svg
    └── og-image.png
```

## Local preview

```bash
python3 -m http.server 4000
open http://localhost:4000
```

## Deployment

Pushing to `main` publishes the site through GitHub Pages. Before publishing, verify the production URL, social-card metadata, internal links, mobile layout, and the downloadable CV path.

## Quality checklist

- [ ] Test the first screen at narrow mobile width.
- [ ] Confirm every project link resolves.
- [ ] Confirm images have useful alternative text.
- [ ] Confirm the page remains readable without animation.
- [ ] Confirm contact and resume links are current.
- [ ] Confirm the public site does not reveal private implementation details.

## License and content

The source is MIT-licensed. Portfolio content, project descriptions, and personal materials are © Yassir Zahidi.

- [Live portfolio](https://y-zahidi.github.io)
- [GitHub profile](https://github.com/y-zahidi)
- [LinkedIn](https://www.linkedin.com/in/yassir-zahidi/)
