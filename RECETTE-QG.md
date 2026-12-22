# QG du Sentinel : revue avant fusion
Cette branche est destinée à la recette. Ne pas publier ni utiliser de données personnelles pour les essais.

## Ce qui change
- Accueil mobile à quatre raccourcis et accès direct aux réserves. La recherche rapide retrouve les rubriques sans modèle. Un vrai modèle Qwen2.5 0,5B embarqué fonctionne via WebAssembly après préparation locale (~491 Mo).
- Compilation du code React courant, cache d’application versionné et vérifié, préparation avant la coupure dans le README.
- Fond administratif de la France métropolitaine et d’outre-mer intégré, grands axes et villes en métropole (données généralisées anciennes, pas d’itinéraires ni de rues détaillées). Carte en ligne facultative. Les repères ne garantissent pas la disponibilité des lieux ni la potabilité de l’eau.
- Fiche familiale effaçable sur l’appareil, sans transmission automatique à l’IA ; export JSON sans la fiche par défaut. La copie HTML autonome n’emporte pas les données personnelles.
- Publication séparée du build : lancement manuel depuis main ou push sur main portant le marqueur explicite [publish-qg]. Aucun autre push ne publie.

## À vérifier avant validation
1. Construire avec Node 24 : `npm ci --legacy-peer-deps`, `npm run lint`, `npm run build` (le poids du modèle est téléchargé sur source épinglée et son SHA-256 est vérifié lors du build).
2. Tester le résultat compilé en HTTPS sur Chrome Android et Safari iPhone : ouvrir avec réseau, préparer le hors-ligne, passer en mode avion, fermer puis rouvrir ; constater le résultat pour l’accueil, la carte, les fiches, les réserves et l’assistant local.
3. Décider du livrable du pack avant la recette commerciale. L’export HTML actuel est une fiche de poche à cinq onglets : repères sous forme de liste, sans fond de carte, sans assistant local ni bibliothèque des 16 guides. Le fait qu’il s’ouvre hors connexion ne prouve pas qu’il contient les fonctions de l’application installable.
4. Vérifier séparément les guides intégrés en mode avion, les PDF achevés dans Fichiers et les archives ZIM déjà téléchargées dans Kiwix. Le catalogue externe exige une connexion. Relire les fiches de secours et les références des repères. Le QG est un outil de préparation, pas un service d’urgence ni un avis médical. Le poids du modèle est livré avec la PWA et stocké sur l’appareil lors de sa préparation ; vérifier le dialogue en mode avion séparément. La carte détaillée nécessite une connexion si aucune archive locale n’a été importée.
5. Signaler les écarts qui empêchent l’utilisation en mode avion. Pas de version commerciale annoncée avant revue sur les appareils réels.

Revue Muse : accord sur l’orientation générale, pas de feu vert pour main tant que l’application installable et le fichier autonome du pack n’ont pas été testés séparément sur Android et iPhone. Consigner appareil, navigateur, étapes et résultat.

## Matrice téléphone — à renseigner, aucun résultat sur appareil réel à ce jour

| Parcours | Condition de test | Résultat attendu |
| --- | --- | --- |
| Application, Chrome Android | Même build sur une origine HTTPS de recette, cache préparé, fermer puis rouvrir en mode avion | Carte intégrée, assistant local, guides intégrés, réserve fictive conservée |
| Application, Safari iPhone | Même build sur la même origine HTTPS, fermer puis rouvrir depuis l’icône en mode avion | Mêmes fonctions |
| HTML du ZIP, Android | Extraire le fichier exact, ouvrir depuis Fichiers en mode avion | Onglets réellement interactifs ; vérifier le périmètre annoncé, pas seulement le titre |
| HTML du ZIP, iPhone | Extraire le fichier exact, ouvrir depuis Fichiers en mode avion | Même vérification ; noter si seul un aperçu s’affiche |

Noter l’appareil, la version du système, le navigateur, le commit ou l’artefact exact et le résultat. Utiliser uniquement des données fictives. La mise en production technique demandée le 22 décembre ne valide pas les essais sur appareils physiques ni le pack commercial.

## Finalisation du 22 décembre 2026
Les posologies non relues renvoient à la notice et au professionnel de santé ; une absence d’alerte dans le comparateur n’est pas une garantie. L’eau du chauffe-eau n’est pas présumée potable. La fiche de poche HTML est explicitement distinguée du QG installable ; le script d’ouverture générale du pare-feu a été retiré. Aucune validation médicale exhaustive, ni test réel Android/iPhone, ni livraison commerciale ne sont revendiqués.

## Correctif du 22 décembre : carte et modèle embarqué

Recette Chromium sur le build de production, largeur 1440 px et 390 px : axe routier et libellés de villes présents après coupure réseau ; taille mobile 390/390 sans défilement horizontal. Qwen 0,5B Q4_K_M (SHA-256 vérifié) chargé dans le navigateur, conservé dans son stockage, puis relancé après fermeture et coupure réseau. Génération réelle en français obtenue sans Ollama ni API. Un essai de liste de trois fruits contenait une catégorie erronée (« Légumes ») : ce petit modèle peut se tromper, même sur une question simple. Le mode de recherche sans modèle reste disponible. Test physique Android et iPhone, performance sur appareils modestes et vérification commerciale restent nécessaires.

## Correctifs suite au premier essai Android de Loïc

- La carte en ligne détaillée OpenStreetMap redevient le défaut avec réseau ; le fond simplifié est explicitement un aperçu de secours. L’import ZIP/PMTiles Shortbread conserve une carte vectorielle détaillée localement. Recette avec l’archive BBBike Languedoc-Roussillon du 21 décembre 2026 (~150 Mo), ville de Perpignan, Chromium 390 px : rues, bâtiments et labels proches visibles après fermeture et relance hors réseau ; aucun débordement horizontal. L’archive France entière (~2,93 Go) est disponible en téléchargement externe et compatible par le même schéma, mais n’a pas été entièrement téléchargée/testée en raison de sa taille.
- IA : le stockage réel du fichier GGUF est vérifié indépendamment de Content-Length ; préparation conjointe QG + IA, lancement automatique sur appareil préparé, délai/annulation et relance sans retéléchargement. Test Chromium tactile 390 px sans Content-Length : génération réelle hors réseau après fermeture/réouverture, arrêt et relance réussis. Une fiche de coupure issue de sources officielles répond immédiatement sans inventer une réponse générative. Essai simulé blocage worker : le délai libère l’interface et permet de relancer. Modèle limité et potentiellement erroné ; restent à tester sur téléphones physiques.
