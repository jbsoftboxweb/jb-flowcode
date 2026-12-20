# JB FlowCode

**Think visually. Build logically. Learn Python.**

JB FlowCode is a browser-based visual flowchart editor designed to help beginners understand programming logic before learning Python syntax.

## Current version

Version 1.0 is the visual editor foundation.

Included:
- Drag-and-drop flowchart blocks
- Start, End, Input, Output, Process, If/Else, While and Repeat nodes
- Click-to-connect mode and directional arrows
- Editable block properties
- Connection list and arrow deletion
- Save/load in browser local storage
- JSON project import/export
- Full-flowchart PNG export
- Canvas zoom, pan, fit view and minimap
- Responsive layout

**Important:** The Preview button currently checks and displays the connected visual path. It does not execute Python yet. The Python code generator and Pyodide execution engine are planned for Stage 2.

## Run locally (developer only)

Install Node.js (LTS), then run:

```bash
npm install
npm run dev
```

Open the local address printed by Vite.

Visitors to the deployed website do not need Node.js or any installation.

## Build

```bash
npm run build
```

The production website is generated in the `dist` folder.

## Deploy to GitHub Pages

1. Create a public GitHub repository named `jb-flowcode` under `jbsoftboxweb`.
2. Upload the project files to the repository.
3. In the repository, open **Settings → Pages**.
4. Under Build and deployment, choose **GitHub Actions**.
5. Add the workflow below as `.github/workflows/deploy.yml`.
6. Commit and push. GitHub Actions will build and publish the website.

### GitHub Actions workflow

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy JB FlowCode to GitHub Pages

on:
  push:
    branches: ["main"]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: "pages"
  cancel-in-progress: true

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v4
      - name: Setup Node
        uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
      - name: Install dependencies
        run: npm install
      - name: Build
        run: npm run build
      - name: Upload artifact
        uses: actions/upload-pages-artifact@v3
        with:
          path: ./dist

  deploy:
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    needs: build
    steps:
      - name: Deploy
        id: deployment
        uses: actions/deploy-pages@v4
```

## Repository URL

`https://github.com/jbsoftboxweb/jb-flowcode`

## Website URL

`https://jbsoftboxweb.github.io/jb-flowcode/`

If you choose a different repository name, update `base` in `vite.config.js` to `/<repository-name>/`.

## Project data and privacy

Projects are saved in the visitor's own browser using local storage. Export a JSON file to back up or transfer a project. No account or server database is included in this version.
