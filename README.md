# refrased.dev

Personal site — projects, experiments, and eight tiny games. Premium dark
agency look, accent-theme loadouts, command palette, zero tracking.

## Stack

- **React 19** + **React Router 7** (clean URLs, back/forward works)
- **Vite 6** build, **Tailwind CSS v4** (via `@tailwindcss/vite`)
- **Motion** for scroll-reveal and hero animation
- Deployed to **GitHub Pages** by GitHub Actions on every push to `main`
  (`.github/workflows/deploy.yml`); `dist/index.html` is copied to
  `dist/404.html` so deep links like `/memory` resolve.

## Structure

```
src/
  data/        projects.js · games.js · themes.js   (single source of content)
  components/  Header · Footer · Hero · Accordion · WorkList · GameCards
               Reveal · PageShell · CommandPalette · CursorGlow
  pages/       Home · Work · Games · ProjectPage · NlpDemo · FakeDemo
               AsciiCam · Faq · Privacy · NotFound
  games/       Snake · Memory · AimTrainer · Reaction · Typing
               Clicker · Minesweeper · Game2048
  App.jsx      routes + theme boot + palette state
public/img/    project artwork (WebP)
```

## Routes

`/` `/work` `/nlp` `/fake` `/ascii` `/ewaste` `/reflay` `/games`
`/snake` `/memory` `/aim` `/reaction` `/typing` `/clicker`
`/minesweeper` `/2048` `/faq` `/privacy`

## Develop

```bash
npm install
npm run dev      # local dev server
npm run build    # production build into dist/
npm run preview  # preview the production build
```

## Notes

- Press **⌘K / Ctrl+K** anywhere for the command palette.
- Accent themes (Crimson, Sky, Void, Jade, Ember, Shadow, Spark) persist in
  `localStorage` under `theme2`; game best-scores are stored the same way.
- ASCII Cam runs 100% locally in the browser — video is never uploaded.
- Project demos are lightweight in-browser heuristics; the full models live
  in their GitHub repos.

