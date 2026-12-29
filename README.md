# AMGOUN LIFT

Site vitrine en français, arabe et anglais. Le site utilise HTML, CSS et JavaScript. Les images WebP, le logo, les icônes et les polices sont hébergés dans le projet.

![Accueil du site AMGOUN LIFT en français sur ordinateur](captures/ordinateur.png)

[Aperçu sur mobile](captures/mobile.png) · [العربية](captures/mobile-ar.png) · [English](captures/desktop-en.png) · [Page complète](captures/page-complete.png)

## Lancer le site

Depuis le dossier du projet, avec Node.js 22 ou plus récent, exécuter la commande suivante.

```sh
node server.mjs
```

Ouvrir [le site local](http://127.0.0.1:8080/). Le serveur local écoute sur le port 8080 et s’arrête avec `Ctrl+C`. Aucune installation de paquet n’est nécessaire. Utiliser le serveur pour permettre au navigateur de charger les icônes SVG.

Les liens directs [français](http://127.0.0.1:8080/?lang=fr), [arabe](http://127.0.0.1:8080/?lang=ar) et [anglais](http://127.0.0.1:8080/?lang=en) permettent de tester chaque version. Une langue passée dans l’URL est prioritaire. Sinon, le site lit la préférence enregistrée lors du dernier changement de langue, puis utilise le français par défaut.

## Vérifier les pages à publier

Depuis le dossier du projet, générer les trois pages puis lancer le serveur de prévisualisation.

```sh
node publication.mjs
node server.mjs --dist
```

Ouvrir la version [française](http://127.0.0.1:8081/index.html), [arabe](http://127.0.0.1:8081/ar.html) ou [anglaise](http://127.0.0.1:8081/en.html). Chaque page contient déjà ses textes et métadonnées dans sa langue. L’adresse de chaque fichier impose sa langue, même si le visiteur en avait choisi une autre. La [racine du site](http://127.0.0.1:8081/) reprend sa préférence.

Sans JavaScript, les liens en haut de page permettent de changer de langue et le formulaire laisse place à un lien direct vers WhatsApp. Avec JavaScript, le visiteur peut changer de langue en cours de saisie sans perdre ses informations.

## Modifier les informations

| Fichier | Contenu à modifier |
| --- | --- |
| `index.html` | Textes français, navigation, services, galerie, formulaire, coordonnées, métadonnées et données structurées LocalBusiness |
| `js/translations.js` | Versions anglaise et arabe, messages d’erreur et introduction du devis dans les trois langues |
| `js/site.js` | Changement de langue, menu, galerie, validation des devis, envoi et secours WhatsApp |
| `Code.gs` | Traitement dans Google Apps Script, stockage privé et notification au propriétaire |
| `css/site.css` | Polices, couleurs dans `:root`, espacement, tailles d’écran et affichage arabe |
| `assets/` | Logo, favicon, icônes, photos et polices avec leurs licences |
| `captures/` | Aperçus du site et de sa version mobile |
| `publication.mjs` | Génération des trois pages, des liens de partage et du plan du site |
| `server.mjs` | Serveur local pour les fichiers sources ou le dossier généré |

- Pour modifier le téléphone, rechercher aussi bien `+212 690 822 644` que `212690822644` dans `index.html`. Les liens téléphoniques utilisent le préfixe `+`. Les liens WhatsApp contiennent uniquement les chiffres. Le formulaire reprend le numéro du bouton WhatsApp flottant.
- Pour modifier le lieu, mettre à jour les liens Maps, la carte intégrée, le bloc JSON-LD, les descriptions et les traductions de la localité.
- L’entreprise est basée à Mohammedia et intervient à Mohammedia, à Casablanca et dans ses environs, ainsi qu’à Rabat, Bouznika et Marrakech. Pour ajouter une ville, modifier le paragraphe `about1`, les descriptions de la page et de partage, la liste `areaServed` dans `index.html` et les traductions dans `js/translations.js`. La carte indique l’adresse de l’entreprise.
- Pour ajouter un texte, placer le texte seul dans une balise avec un attribut `data-t` et reprendre sa clé dans `en` et `ar`. Les attributs `data-alt`, `data-title` et `data-label` permettent de traduire les descriptions d’images, le titre de la carte et les noms accessibles des commandes. Conserver une seule clé de traduction par balise.
- Le logo est une version vectorielle retracée à partir du visuel fourni. Le pied de page réutilise le groupe `brand` de `assets/logo.svg`. En cas de remplacement, conserver ce groupe et adapter la zone de dessin du SVG dans le pied de page.

## Devis et confidentialité

Un lien de service présélectionne le service correspondant. Les champs obligatoires sont le nom, le téléphone, la ville et le service. L’adresse e-mail et le message sont facultatifs.

Le site propose une demande en ligne quand l’attribut `data-endpoint` du formulaire `devis` contient l’URL publique du déploiement Google Apps Script. Sans cette URL, le site conserve le parcours WhatsApp avec confirmation dans l’application.

Le navigateur envoie les données du devis par POST à Google. Le script ajoute une ligne dans le fichier privé et envoie le détail au compte qui a exécuté l’installation. La page affiche la référence après confirmation de l’enregistrement. Une réponse manquante laisse le formulaire rempli et propose WhatsApp. Une nouvelle tentative avec les mêmes données dans le même onglet réutilise la référence. Recharger la page efface cette référence.

La colonne « Notification » indique si l’envoi a été accepté par le service de messagerie. Un déclencheur horaire reprend les envois en attente, notamment si le quota d’e-mails est atteint. Les appels publics peuvent créer des demandes, sans accès en lecture au tableau. Aucun contenu client ne doit être versé dans ce dépôt. Seule la préférence de langue est stockée par le site dans le navigateur. La carte intégrée utilise Google Maps.

### Installer ou rétablir le service

1. Dans [Google Apps Script](https://script.google.com/home), créer un projet autonome sous le compte qui recevra les demandes. Y copier [Code.gs](Code.gs).
2. Exécuter `installer`, autoriser le script et ouvrir le lien du tableau fourni par le journal d’exécution. Conserver un accès restreint. Le script mémorise la feuille et le destinataire dans les propriétés privées du projet. Une deuxième exécution réutilise le même classeur.
3. Déployer en application Web, avec exécution en tant que propriétaire et accès pour tous, y compris les visiteurs sans compte. Seul le point d'envoi est public. Ne pas partager le projet Apps Script ou le classeur.
4. Placer l’URL HTTPS de déploiement finissant par `/exec` dans `data-endpoint` du formulaire dans `index.html`. Laisser la valeur vide pour revenir à WhatsApp. Ne pas utiliser le lien de test `/dev`.
5. Après une mise à jour de `Code.gs`, déployer une nouvelle version depuis « Gérer les déploiements » pour garder la même URL. Le site publié est généré par GitHub Actions avec `node publication.mjs`.

## Ajouter une réalisation

1. Obtenir l’autorisation de publication et vérifier l’absence de données personnelles ou confidentielles sur la photo.
2. Enregistrer une grande version et une miniature WebP dans `assets/images/`. Les photos actuelles mesurent 1 200 et 600 pixels de large. Éviter d’agrandir une image de faible résolution.
3. Dupliquer un lien dans `<div class="gallery">` de `index.html`. Renseigner la grande image dans `href` et la miniature dans `src`. Corriger ses dimensions, le texte français de `alt` et la clé unique `data-alt`.
4. Ajouter les deux traductions de cette clé à `js/translations.js`. La navigation et l’agrandissement prennent en compte automatiquement le nouveau lien.
5. Vérifier le recadrage de la miniature et l’image agrandie sur téléphone et ordinateur.

## Sources des visuels et des coordonnées

La [fiche Google Maps](https://www.google.com/maps?cid=16044687170997889614) et le [compte Instagram](https://www.instagram.com/amgounlift/) correspondent aux coordonnées fournies. La carte utilise [les coordonnées GPS transmises](https://www.google.com/maps/search/?api=1&query=33.6835563,-7.3856494). Le lien officiel Facebook reste à confirmer.

Le premier lien transmis montre le [logo](https://maps.app.goo.gl/kySoPVxWk292wsf9A). Les huit autres contiennent les photos d’AMGOUN LIFT dont la réutilisation a été autorisée pour ce site. La galerie utilise exclusivement ces photos locales.

| Fichier WebP | Source |
| --- | --- |
| `technicien` | [Intervention sur une cabine](https://maps.app.goo.gl/1TMwhqiVyYsVaB3CA) |
| `armoire` | [Armoire de commande](https://maps.app.goo.gl/a6RzTzABxgUibFGX9) |
| `depannage` | [Outillage de dépannage](https://maps.app.goo.gl/wWSwmfFzjzKqjAaz6) |
| `boutons` | [Boutons de cabine](https://maps.app.goo.gl/Rh9yjiJXt5q7xDED8) |
| `diagnostic` | [Carte électronique](https://maps.app.goo.gl/oRMuNDCdCqvKbb8e8) |
| `moteur` | [Moteur et câbles](https://maps.app.goo.gl/XqCgHyQXKG2FTHrU7) |
| `maintenance` | [Contrôle de maintenance](https://maps.app.goo.gl/gWAydvQTrLJULuA66) |
| `gaine` | [Gaine d’ascenseur](https://maps.app.goo.gl/qRGifxKS4KdHzFi17) |

Trois photographies d’illustration sous [licence Unsplash](https://unsplash.com/license) sont utilisées en dehors de la galerie.

- L’accueil utilise la [cabine photographiée par Petr](https://unsplash.com/photos/white-wooden-door-with-black-metal-door-lever-UlH5Bj0-9aU).
- La rubrique Dépannage utilise l’[afficheur photographié par Bagzhan Sadvakassov](https://unsplash.com/photos/a-stainless-steel-wall-with-a-clock-and-thermometer-3M8gmoGTnUk).
- La rubrique Installation utilise le [hall photographié par Edwin Chen](https://unsplash.com/photos/white-wooden-door-closed-in-room-bIghQbDIcY4).

## Préparer la mise en ligne

Une fois le domaine connu, exécuter cette commande depuis la racine du projet en remplaçant la valeur entre guillemets par l’adresse complète du domaine, commençant par `https://`.

```sh
node publication.mjs "ADRESSE_HTTPS_DU_SITE"
```

La commande crée ou met à jour `dist/`, copie les ressources publiques et génère les liens de langues, les URL absolues de partage, la balise canonique, `sitemap.xml` et `robots.txt`. Elle suppose que le site sera à la racine du domaine. Publier uniquement le contenu de `dist/` sur un hébergement statique HTTPS. Refaire cette étape après chaque modification et retirer du dossier les éventuels anciens fichiers devenus inutiles.

Le dépôt contient les sources et les captures d’écran. La commande `node publication.mjs` recrée l’aperçu sans domaine dans `dist/`. Pour disposer du plan du site et des liens absolus de partage, utiliser la commande ci-dessus avec le domaine définitif. Effectuer les modifications dans les sources, car la génération remplace les pages dans `dist/`. Pour partager une langue précise, utiliser le lien direct vers `index.html`, `ar.html` ou `en.html`.

## Contrôles avant publication

- Essayer les largeurs de 320, 375, 390, 430, 768, 1 024 et 1 440 px dans chaque langue. Contrôler le sens de lecture en arabe et l’affichage des numéros.
- Tester les ancres, le menu, la navigation au clavier, les flèches et le balayage tactile des photos.
- Vérifier les liens d’appel, d’e-mail, de localisation et de WhatsApp. En mode WhatsApp, vérifier le message avant envoi. En mode formulaire en ligne, utiliser des données fictives pour contrôler la référence, la ligne et la notification.
- Vérifier la carte et les aperçus de partage sur le domaine final.

