# [dovh.io](https://dovh.io)

Personal website built with [Hugo](https://gohugo.io/) and a local copy of [PaperMod](https://github.com/adityatelange/hugo-PaperMod).

## Local development

Install [Hugo Extended 0.172.3](https://github.com/gohugoio/hugo/releases/tag/v0.172.3) to match the deployment workflow. Run `hugo server` from the repository root and open [localhost:1313](http://localhost:1313/).

- Edit the homepage introduction, featured projects, and social links in `config.yml`.
- The homepage uses `layouts/partials/home_info.html` and `assets/css/extended/home.css`.
- The bio lives in `content/about/index.md` and articles live in `content/posts/`.
- Hugo builds the search index from pages and featured projects. Set `searchHidden: true` in a page’s front matter to omit it from search.
- Hugo renders 1200 × 630 sharing cards from the owl logo and post titles in `layouts/partials/share-card.html`.

## Before committing photos

Export photos with location data disabled. To check for GPS metadata locally, install [ExifTool](https://exiftool.org/) and run `./scripts/check-images.sh` from the repository root. It checks `content`, `static`, and `assets` and reports filenames without printing coordinates. You can also pass a directory such as `./scripts/check-images.sh public` after building.

The check is optional and leaves files untouched. If it flags a photo, export a clean copy and verify its orientation before committing.

## Deployment

Run `hugo --minify` to build the site into `public/`. On pushes to `master`, the [GitHub Pages workflow](.github/workflows/gh-pages.yml) publishes the build to the `gh-pages` branch.
