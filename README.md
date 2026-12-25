# Yassir Zahidi — Personal Portfolio

> Source for [y-zahidi.github.io](https://y-zahidi.github.io), a single-page portfolio for security engineering, data systems, backend work, and practical product design.

![Portfolio source](https://img.shields.io/badge/status-live-ffe14d?labelColor=1737d6)
![Hosting](https://img.shields.io/badge/hosting-GitHub_Pages-ffe14d?labelColor=1737d6)
![Build](https://img.shields.io/badge/build-no_framework-ffe14d?labelColor=1737d6)

## Purpose

The site is the narrative layer above the GitHub portfolio. It introduces the person behind the projects, explains the working method, surfaces selected evidence, and gives visitors a direct path to the relevant case studies and professional contact points.

The public story is intentionally broader than a single job title: it connects security validation, detection engineering, databases, backend systems, Linux operations, data analysis, and practical product work.

## Design and implementation

- Semantic HTML, CSS, and vanilla JavaScript with no build step.
- One Line World design: a single canvas line (`assets/line.js`) draws the world, then becomes a new drawing in every section.
- Sigma converter (`assets/sigma.js`): turns simple Sigma rules into Wazuh, Splunk, KQL, and Suricata, entirely in the browser.
- Country outlines (`assets/world.js`) from [Natural Earth](https://www.naturalearthdata.com/), public domain.
- Responsive layout, readable contrast, a still version for reduced motion, and a print style.
- Schema.org JSON-LD for `Person` and `WebSite` entities.
- Open Graph and Twitter card metadata with a 1200×630 social image.
- `humans.txt`, `sitemap.xml`, `robots.txt`, `404.html`, and `.well-known/security.txt`.
- Gilda Display and Karla typography.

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
    ├── line.js
    ├── world.js
    ├── sigma.js
    ├── favicon.svg
    └── og-image.png
```

## Local preview

```bash
python3 -m http.server 4000
open http://localhost:4000
```

## Deployment

Pushing to `main` publishes the site through GitHub Pages. Before publishing, verify the production URL, social-card metadata, internal links, and mobile layout.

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
