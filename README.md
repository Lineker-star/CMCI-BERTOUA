# CMCI Bertoua

Site de l’Église du Quartier Général de la CMCI à Bertoua, Cameroun : pages publiques, espace membre et administration.

Next.js (export statique), Tailwind CSS, Supabase, Leaflet. Déployé sur Hostinger par GitHub Actions.

## Développer

```bash
npm install
cp .env.example .env.local   # puis ajoutez la clé publiable Supabase
npm run dev                  # http://localhost:3000
```

| Commande | Rôle |
| --- | --- |
| `npm run build` | Construit le site dans `out/` |
| `npm test` | Tests unitaires |
| `npm run test:e2e` | Tests dans Chrome, après `npm run build` |
| `npm run lint`, `npm run typecheck` | Vérifications du code |
| `npm run seed:generate` | Régénère le contenu de départ de la base |

Les photos originales ne sont pas dans le dépôt ; leurs versions optimisées sont dans `public/images`.

- [Architecture et base de données](docs/ARCHITECTURE.md)
- [Mise en ligne, étape par étape](docs/DEPLOYMENT.md)
