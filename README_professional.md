::: {align="center"}
# JB FlowCode

### Think visually. Build logically. Learn Python.

A browser-based visual flowchart editor that helps beginners understand
programming logic before moving on to Python syntax.

[**Open JB FlowCode**](https://jbsoftboxweb.github.io/jb-flowcode/) ·
[Repository](https://github.com/jbsoftboxweb/jb-flowcode)
:::

------------------------------------------------------------------------

## Preview

```{=html}
<!--
Add your 1920 × 877 screenshot to the repository at:
docs/images/jb-flowcode-preview.png

The image is displayed responsively at the available README width while
preserving its original aspect ratio.
-->
```
```{=html}
<p align="center">
```
`<img
    src="docs/images/jb-flowcode-preview.png"
    alt="JB FlowCode visual flowchart editor"
    width="100%"
  />`{=html}
```{=html}
</p>
```
## Overview

JB FlowCode is a visual flowchart editor for designing and organizing
programming logic. Build a flowchart with connected blocks, edit their
properties, and save or export your work directly from the browser.

**Current release: Version 1.0 --- Visual Editor Foundation**

## Features

### Flowchart editor

-   Drag-and-drop flowchart blocks.
-   Start, End, Input, Output and Process nodes.
-   If/Else decision nodes.
-   While and Repeat loop nodes.
-   Click-to-connect mode with directional arrows.

### Editing and navigation

-   Edit block properties.
-   View connections and delete individual arrows.
-   Zoom and pan around the canvas.
-   Fit the flowchart to the view.
-   Use the minimap to navigate larger diagrams.

### Save and export

-   Save and load projects in browser local storage.
-   Import and export projects as JSON.
-   Export the complete flowchart as a PNG image.

### Browser experience

-   Responsive layout for different screen sizes.
-   Visitors can use the deployed website without installing development
    tools.

## Current limitations

The **Preview** button currently checks and displays the connected
visual path. It does not run Python code.

Python code generation and a Pyodide-based execution engine are planned
for Stage 2.

## Run locally

These steps are for development. Visitors using the live website do not
need Node.js or npm.

### Requirements

-   [Node.js (LTS)](https://nodejs.org/)
-   npm (included with Node.js)

### Setup

1.  Clone the repository:

    ``` bash
    git clone https://github.com/jbsoftboxweb/jb-flowcode.git
    ```

2.  Open the project folder:

    ``` bash
    cd jb-flowcode
    ```

3.  Install dependencies:

    ``` bash
    npm install
    ```

4.  Start the development server:

    ``` bash
    npm run dev
    ```

Open the local URL printed by Vite in your browser.

### Create a production build

``` bash
npm run build
```

Vite generates the production files in the `dist` directory.

## Deploy to GitHub Pages

This project is configured for deployment to GitHub Pages using GitHub
Actions.

1.  Push the project to the `jbsoftboxweb/jb-flowcode` repository.
2.  In the repository, open **Settings → Pages**.
3.  Under **Build and deployment**, select **GitHub Actions**.
4.  Add the workflow below at `.github/workflows/deploy.yml`.
5.  Commit and push to the `main` branch. The workflow will build and
    deploy the site.

### GitHub Actions workflow

``` yaml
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

**Live website:** https://jbsoftboxweb.github.io/jb-flowcode/

If you use a different repository name, update the `base` setting in
`vite.config.js` to `/<repository-name>/`.

## Development roadmap

### Version 1.0 --- Visual editor foundation

-   [x] Drag-and-drop flowchart blocks
-   [x] Programming logic nodes
-   [x] Flowchart connections and directional arrows
-   [x] Block property editing
-   [x] Browser-based save and load
-   [x] JSON import and export
-   [x] PNG export
-   [x] Canvas navigation tools
-   [x] Responsive layout

### Stage 2 --- Python integration (planned)

-   [ ] Generate Python code from flowcharts
-   [ ] Execute Python using Pyodide
-   [ ] Add an interactive code preview
-   [ ] Expand the programming workflow

## Privacy and project data

Projects are stored in the visitor's own browser using local storage.
There is no account system or server-side project database in Version
1.0.

Export a project as a JSON file if you want to back it up or move it to
another browser or device.

## Project links

-   **Live website:** https://jbsoftboxweb.github.io/jb-flowcode/
-   **GitHub repository:** https://github.com/jbsoftboxweb/jb-flowcode
-   **Developer:** [JB Softbox](https://github.com/jbsoftboxweb)

## License

This project is licensed under the MIT License. See the
[`LICENSE`](LICENSE) file for details.

------------------------------------------------------------------------

::: {align="center"}
**JB FlowCode**\
*Think visually. Build logically. Learn Python.*

Made with care by **JB Softbox**
:::
