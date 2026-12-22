# Guide de démarrage manuel en local — mePOS Platform

## Prérequis
- **Node.js** `>= 18` et **npm**
- **Docker Desktop** (pour la base de données PostgreSQL)

---

## Étape 1 : Installer les dépendances
À la racine du projet (`c:\Users\smairia\Desktop\MePos`), exécuter :
```powershell
npm install
```

## Étape 2 : Démarrer la base de données PostgreSQL
Assurez-vous que **Docker Desktop** est démarré, puis exécutez à la racine :
```powershell
docker compose up -d db
```

## Étape 3 : Lancer chaque application (dans 5 terminaux séparés)
Ouvrez 5 terminaux à la racine du projet et lancez une commande par terminal :

1. **Stock Backend API** (port `5000`) :
   ```powershell
   npm run dev:stock:backend
   ```

2. **Stock Frontend** (port `5173`) :
   ```powershell
   npm run dev:stock:frontend
   ```

3. **Caisse** (port `5174`) :
   ```powershell
   npm run dev:caisse
   ```

4. **Backoffice Backend API** (port `5001`) :
   ```powershell
   npm run dev:backoffice:backend
   ```

5. **Backoffice Frontend** (port `5175`) :
   ```powershell
   npm run dev:backoffice
   ```

---

## URLs locales
- **Stock Frontend** : http://localhost:5173
- **Caisse** : http://localhost:5174
- **Backoffice Frontend** : http://localhost:5175
- **Stock Backend API** : http://localhost:5000
- **Backoffice API** : http://localhost:5001
