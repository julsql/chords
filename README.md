# Gratte

Carnet de chansons guitare, open source : accords et paroles, transposition, capo, doigtés au
toucher, défilement automatique,
lecture avec une vidéo YouTube calée sur les paroles synchronisées de lrclib.net, synchronisation entre appareils.

```bash
npm install
npm run dev          # http://localhost:5173 (token de développement : dev)
npm test
npm run build && GRATTE_TOKEN=<secret> npm start   # http://localhost:3000
```

L'import par adresse ou par bookmarklet lit une page à la fois, à ta demande, pour ta bibliothèque
privée.

Le dépôt ne contient aucune chanson protégée : ta bibliothèque reste chez toi.
