# FCPP Tournoi Challenge · FC Pays de Palluau

Site des tournois de jeunes du FCPP : inscription des clubs en ligne, validation par les organisateurs,
tirage au sort, saisie des scores, classements et phase finale en direct. Fonctionne sur ordinateur et sur téléphone.

- **Site en ligne** : https://fcpp-tournoichallenge.github.io/
- **Télécharger le site complet (zip)** : [dernière version publiée](https://github.com/FCPP-TournoiChallenge/fcpp-tournoichallenge.github.io/releases/latest)

## Ce que fait le site

**Pour les clubs (public)**
- Accueil : les tournois (une carte par catégorie), compte à rebours jusqu'au coup d'envoi.
- Formulaire d'inscription : nom du club, logo, département, commune, division, responsable (nom, téléphone, e-mail),
  liste des joueurs (prénom, nom, n° de licence, année de naissance), accord sur l'utilisation des données.
- Page de chaque tournoi : classements des poules, programme et résultats des matchs (badge « EN DIRECT » pendant un match),
  tableau de la phase finale avec podium, liste des équipes. La liste des joueurs n'est **jamais** publique.

**Pour les organisateurs (espace protégé)**
- Tableau de bord, lien d'inscription à envoyer aux clubs (bouton « Copier »).
- Inscriptions : accepter, refuser, remettre en attente, voir les joueurs, exporter en CSV (Excel).
- Paramètres de chaque tournoi, tous libres :
  - catégorie, date, lieu, années de naissance, date limite ;
  - nombre maximum d'équipes, d'équipes par club, de joueurs (minimum et maximum), licence obligatoire ou non ;
  - format : nombre de poules, matchs simples ou aller-retour, qualifiés par poule, tirage par chapeaux (selon la division) ou au hasard,
    phase finale à élimination directe (tirs au but en cas d'égalité), match pour la 3e place ;
  - points victoire / nul / défaite et ordre des critères de départage (différence de buts, buts marqués, confrontation directe,
    buts encaissés, victoires) ;
  - planning : heure du premier match, durée, pause, nombre et noms des terrains, pause avant la phase finale ;
  - frais d'inscription : montant, paiement sur place / en ligne (lien HelloAsso) / virement.
- Tirage au sort animé, matchs et horaires générés automatiquement (une équipe ne joue jamais deux matchs en même temps).
- Saisie des scores : les classements, la phase finale et le podium se mettent à jour tout seuls.
- Club et données : nom de l'événement, logo, sauvegarde dans un fichier (et en démonstration : mot de passe, rechargement, exemple, remise à zéro).
- Organisateurs (administrateur, version en ligne) : créer les comptes par identifiant et mot de passe, changer un mot de passe, supprimer.

## Deux modes

- **Démonstration** (`js/config.js` vide) : les données restent dans le navigateur de chaque visiteur (bandeau orange en haut).
  Mot de passe organisateurs : `fcpp2027`. Pratique pour montrer le site, mais une inscription envoyée par un club n'arrive pas chez vous.
- **En ligne** (`js/config.js` rempli) : base **Supabase** partagée. Les inscriptions arrivent chez les organisateurs, les scores
  s'affichent en direct chez tout le monde, les organisateurs se connectent avec leur identifiant et leur mot de passe.

## Brancher Supabase (environ 10 minutes, une seule fois)

1. **Créer le projet** : sur <https://supabase.com>, « Start your project », se connecter (compte GitHub ou e-mail),
   « New project » : nom `challenge-vendee`, mot de passe de base de données (à garder), région **Paris (eu-west-3)**, offre **Free**.
2. **Créer les tables** : menu **SQL Editor** → « New query » → coller tout le contenu de `supabase/schema.sql` → **Run**.
   Le message « Success. No rows returned » est normal.
3. **Fermer les inscriptions libres de comptes** : **Authentication** → **Sign In / Providers** (ou *Settings*) →
   désactiver « **Allow new users to sign up** ». Seuls les comptes que vous créez pourront se connecter.
4. **Créer le compte administrateur** : **Authentication** → **Users** → « Add user » → « Create new user » :
   e-mail + mot de passe, cocher « Auto Confirm User ». Puis, dans le **SQL Editor** :
   ```sql
   insert into public.organisateurs (user_id, nom, role)
     select id, 'Prénom Nom', 'admin' from auth.users where email = 'adresse@exemple.fr'
     on conflict (user_id) do update set role = 'admin';
   ```
5. **Déployer la fonction des comptes** : **Edge Functions** → « Deploy a new function » → « Via Editor », nom `organisateurs`,
   coller `supabase/functions/organisateurs/index.ts`, « Deploy function ». Dans l'onglet **Settings** de la fonction,
   désactiver « **Verify JWT with legacy secret** » (la fonction vérifie elle-même que l'appelant est administrateur).
6. **Relier le site** : **Project Settings** → **API Keys** : copier l'adresse du projet et la clé **publishable** (`sb_publishable_…`)
   dans `js/config.js`. Cette clé est faite pour être visible : la sécurité vient des règles de la base.
   **Ne jamais y mettre une clé secrète (`sb_secret_…`) ni l'ancienne clé `service_role`.**
7. **Créer les organisateurs** : se connecter sur le site (Organisateurs) avec l'e-mail administrateur, puis
   **Organisation → Organisateurs** : nom, **identifiant**, mot de passe, rôle (organisateur ou administrateur).
   Les organisateurs se connectent ensuite avec leur identifiant. L'administrateur peut changer un mot de passe ou supprimer un compte.
8. **Créer les tournois** : « + Nouveau tournoi », régler les paramètres, puis copier le lien d'inscription depuis le tableau de bord
   et l'envoyer aux clubs.

Projet actuel : `challenge-vendee` (organisation « FC Pays de Palluau », région Paris, offre gratuite).

### Ce que garantit la base

| Qui | Peut | Ne peut pas |
|---|---|---|
| Visiteur, club | voir les tournois, poules, matchs, classements, équipes ; **s'inscrire** (contrôles faits par le serveur : tournoi ouvert, date limite, nombre de joueurs, limite par club) | voir les joueurs et les coordonnées, modifier quoi que ce soit |
| Compte non déclaré organisateur | rien de plus qu'un visiteur | se connecter à l'espace organisateurs |
| Organisateur (identifiant) | gérer tournois, inscriptions, tirages et scores | créer ou supprimer des comptes |
| Administrateur | tout, plus la page Organisateurs (créer un compte, changer un mot de passe, supprimer) | supprimer son propre compte |
| Organisateur | tout gérer ; un score ne modifie que son match (deux organisateurs peuvent saisir en même temps) ; si deux personnes modifient les paramètres d'un même tournoi en même temps, la seconde est prévenue et rien n'est écrasé | — |

L'offre gratuite de Supabase suffit largement (500 Mo de base). Un projet gratuit **sans aucune visite pendant une semaine est mis en pause** :
le réactiver d'un clic dans le tableau de bord Supabase, ou ouvrir le site de temps en temps à l'approche du tournoi.

## Mettre le site en ligne sur GitHub Pages

1. Créer un dépôt sur GitHub (par exemple `challenge-vendee`).
2. Y déposer **le contenu** de ce dossier (`index.html` à la racine, avec `style.css`, `js/`, `assets/`, `.nojekyll`) :
   bouton « Add file » → « Upload files », glisser les fichiers et dossiers, puis « Commit changes ».
3. Dans le dépôt : **Settings** → **Pages** → « Deploy from a branch » → branche `main`, dossier `/ (root)` → **Save**.
4. Une minute plus tard, le site est en ligne à l'adresse `https://<votre-compte>.github.io/challenge-vendee/`.

Site actuel : dépôt `FCPP-TournoiChallenge/fcpp-tournoichallenge.github.io` (organisation GitHub du tournoi),
en ligne à l'adresse **https://fcpp-tournoichallenge.github.io/**.

Avec un compte GitHub gratuit, le dépôt doit être **public** pour utiliser GitHub Pages : n'y mettez jamais de données
de joueurs (les sauvegardes `.json` restent sur votre ordinateur).

**Après une modification** : augmenter le numéro `?v=…` des fichiers dans `index.html` (ex. `?v=1.1.1`),
sinon certains navigateurs garderaient l'ancienne version en mémoire.

## Organisation des fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | page unique du site |
| `style.css` | présentation (ordinateur, tablette, téléphone) et animations |
| `js/logique.js` | calculs purs : classements et départages, tirage, calendrier, planning, tableau final |
| `js/donnees.js` | listes (départements, catégories, divisions), réglages par défaut, stockage, exemple |
| `js/app.js` | écrans : accueil, inscription, pages des tournois, espace organisateurs |
| `js/config.js` | adresse et clé publique Supabase (vides = démonstration) |
| `js/distant.js` | synchronisation avec Supabase : n'envoie que ce qui change, temps réel |
| `supabase/schema.sql` | tables, règles de sécurité et fonctions de la base (à exécuter une fois) |
| `supabase/functions/organisateurs/index.ts` | fonction serveur qui crée et supprime les comptes organisateurs (administrateur) |
| `assets/logo.png` | logo officiel du FC Pays de Palluau |

## Données personnelles

Les joueurs sont surtout des mineurs : le formulaire ne demande que le minimum (prénom, nom, licence, année de naissance),
la liste n'est visible que des organisateurs, et elle est à supprimer après le tournoi (bouton 🗑 ou « Tout effacer »).

## Droits d'utilisation

© 2026 [Oussama Fertini](https://www.linkedin.com/in/oussama-fertini-2b5bb21a2/), concepteur et développeur du site. Tous droits réservés.
Utilisation réservée au FC Pays de Palluau ; toute autre copie, réutilisation ou adaptation est interdite
sans accord écrit. Le détail est dans [LICENSE](LICENSE).
