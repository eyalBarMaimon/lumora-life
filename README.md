# Lumora Life

A colorful 3D open-world life simulation in Hebrew and English (three.js + Vite).

**Play:** https://eyalbarmaimon.github.io/lumora-life/

## Run locally

```
npm install
npm run dev      # game + account server at http://localhost:5173
```

`npm run build && npm start` serves the production build with the account server.

On GitHub Pages there is no server, so accounts and saves stay on each device (passwords are hashed with PBKDF2 in the browser).
With `server.js` running, accounts, cloud saves and the social feed are shared between devices.
