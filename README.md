# LE QG DU SENTINEL — LE QUARTIER GÉNÉRAL
### Portail Autonome Hors-Ligne de Survie, Cartographie Eau & Hôpitaux de France, Premiers Secours & Résilience Blackout

**Développé et conçu par LORN Digital Studio**  
*Licence & Propriété Intellectuelle : © 2026 LORN Digital Studio. Tous droits réservés.*

---

## À faire avant une coupure

**Le meilleur moment pour télécharger et préparer le QG, c’est maintenant, avec une connexion stable.** Ne comptez pas sur un premier lancement lorsque le réseau est déjà coupé.

1. Ouvrez la version du QG que vous comptez utiliser, **sur chaque appareil**. Sur téléphone, ajoutez-la à l’écran d’accueil via **Installer** si le navigateur le propose.
2. Avec le Wi-Fi, cliquez **Préparer le QG complet et son IA** (ou **Installer → Préparer le QG et son IA**). Ce parcours unique stocke l’application et le modèle Qwen inclus (~491 Mo, prévoyez au moins 550 Mo libres). Attendez **Application et IA préparées hors connexion** ; l’IA se lance ensuite automatiquement en ouvrant sa rubrique.
3. **Carte** ouvre la carte détaillée OpenStreetMap quand le réseau est disponible. Pour conserver rues et bâtiments sans internet : **Carte détaillée hors ligne → Télécharger / importer**, choisir France entière (~2,93 Go) ou une région, puis importer le fichier ZIP BBBike Shortbread téléchargé. Le QG le conserve localement, sans connexion ni préchargement de tuiles OSM. À défaut d’une archive, l’aperçu de secours intégré comprend uniquement limites, grands axes et villes (Natural Earth, non exhaustif).
4. Si vous avez besoin de documents supplémentaires, téléchargez-les et vérifiez que les fichiers s’ouvrent. Dans **IA locale**, le modèle Qwen2.5 0,5B préparé avec l’installation se charge automatiquement. Aucun téléchargement supplémentaire ni serveur n’est requis sur un appareil préparé. La recherche sans modèle et le dialogue Ollama facultatif restent disponibles.
5. Activez le **mode avion**, fermez le QG, puis relancez-le. Vérifiez la carte détaillée importée à fort zoom, vos réserves, lancez le modèle IA et testez une question ordinaire (par exemple « trois fruits pour mes courses »), la recherche intégrée et les documents dont vous aurez besoin. Recommencez après une mise à jour ou si le navigateur efface les données du site.

Le fond intégré donne des repères géographiques généraux. Il ne garantit ni l’actualité des points affichés ni leur disponibilité. Pour les données cartographiques : [Contours administratifs, édition 2026](https://www.data.gouv.fr/datasets/contours-administratifs), data.gouv.fr / IGN, [ODbL](https://opendatacommons.org/licenses/odbl/1-0/). Le [GeoJSON d’origine](https://contours-administratifs-files.data.gouv.fr/2026/geojson/departements-1000m.geojson) est fourni sans modification dans `public/maps/`. Le fond détaillé en ligne provient d’OpenStreetMap. Les archives Shortbread BBBike (ZIP/PMTiles) sont importables sans décompression manuelle, conservées sur l’appareil, et rendues dans Leaflet hors réseau ; voir [catalogue](https://data.bbbike.org/osm/region/europe/france/). La région choisie est couverte jusqu’au niveau de détail des données disponibles ; aucun calcul d’itinéraire hors ligne. Les axes et villes intégrés proviennent de [Natural Earth Roads 5.0.0](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/roads/) et Populated Places 5.1.2, domaine public, extraits géographiques à résolution généralisée (voir `public/maps/SOURCES.md`). Ils ne constituent pas une carte de navigation actuelle.

## Présentation Générale

**LE QG DU SENTINEL (Le Quartier Général)** est une application web et mobile autonome, conçue pour proposer un **socle consultable hors ligne après préparation** et activée d'office en **Mode ECO Power OLED (`#000000`)** afin de réduire au maximum la consommation électrique sur batterie d'ordinateur portable ou de smartphone.

### Fonctionnalités Principales

1. **🗺️ Cartographie Tactique & Régions de France (`Carte France`)**
   - Menu déroulant des **13 régions métropolitaines de France** (+ vue nationale).
   - **Repères indicatifs : disponibilité et qualité de l’eau à confirmer sur place** :
     - **💧 Points signalés comme potables** : vérifiez la signalisation locale ou les consignes officielles avant de boire.
     - **🚰 Points d’eau brute ou de statut inconnu** : ne les considérez pas comme potables.
     - **🏥 Hôpitaux & Cliniques** : CHU, Centres Hospitaliers régionaux, hôpitaux d'instruction des armées (HIA) et cliniques disposant d'urgences 24h/24.
   - **Regroupement progressif au zoom (`Clusters Zoom`)** : affiche le décompte `💧 Potable · 🚰 Non Potable · 🏥 Soins` par zone et dégroupe automatiquement les points lorsque vous zoomez.
   - **Scanner OpenStreetMap (Overpass API) avec cache local persistant** : bouton `💧🚰🏥 Recenser Villages & Zone (OSM)` pour aspirer et sauvegarder hors-ligne toutes les fontaines, puits, sources et cliniques d'une zone.
   - **Pointage sans GPS (Recoupement boussole à 2 amers & Navigation à l'estime)** + Export `.GPX`.

2. **📚 Documentation d'Urgence (Fusion Premiers Secours + Sac 72h + Outils Critiques + 16 Manuels)**
   - **🫀 Premiers Secours (8 Urgences Vitales complètes)** :
     1. Malaise cardiaque (RCP 100–120/min & DAE)
     2. Inconscience qui respire (Position Latérale de Sécurité — PLS)
     3. Hémorragie externe (Compression directe & Garrot tourniquet)
     4. Étouffement / Obstruction des voies aériennes (5 claques + 5 compressions de Heimlich)
     5. Brûlure thermique, chimique ou électrique (Règle des 20)
     6. Noyade & Hypothermie d'immersion (5 insufflations initiales)
     7. Coup de chaud / Hyperthermie maligne
     8. Piqûre d'hyménoptère ou Morsure de vipère (Immobilisation sans garrot ni succion)
   - **Référentiel documentaire de santé** : distinct de l’assistant local et à relire avant diffusion commerciale. Ne fournit pas d’avis personnalisé.
   - **🧭 Matrice Décisionnelle d'Évacuation vs Confinement** : arbre de décision pondéré sur 8 critères + table des risques de mortalité en Micromorts.
   - **🚨 Balise SOS Acoustique (750 Hz CW) & Optique Plein Écran + Traducteur Morse**.
   - **🎒 Check-list Sac d'Évacuation 72h & Calculateur d'Eau / Calories & Dosage Chlore/Javel**.
   - **📖 16 Manuels de Survie Illustrés** mis en page pour une lecture rapide et téléchargeables en 1 clic, + explorateur direct d'archives hors-ligne `.ZIM` (Kiwix / WikiMed).

3. **📦 Stock de Survie & Inventaires Multi-Listes (`Stock de Survie`)**
   - Création et gestion de **plusieurs listes de stocks** (Maison, Sacs 72h, Véhicule, Pharmacie).
   - Suivi du **nombre de produits**, des **quantités exactes** et des **dates d'expiration** avec alertes visuelles (Méthode FEFO : *First Expired, First Out*) et export `.CSV`.

4. **📲 Installation sur Téléphone en Cas de Coupure Internet (`Installer sur Téléphone`)**
   - **Application Mobile PWA Hors-Ligne** installable sur l'écran d'accueil Android et iPhone (`manifest.webmanifest` + Service Worker).
   - **Fiche de poche HTML expérimentale** : export distinct, sans données personnelles. Le mode « Carte/Eau » de cet export est une liste de repères et de coordonnées, pas la carte intégrée. L’assistant local et la bibliothèque des 16 guides sont dans l’application installable, pas dans cet export. L’ouverture du HTML sur Android et iPhone reste à tester.
   - **Accès Wi-Fi local (`LAN`)** si un serveur a été configuré sur un réseau privé de confiance.

5. **⚡ Survie Sans Électricité & Résilience Blackout (`Blackout`)**
   - **Check-list Chronologique Interactive (0–15 min · 1h–24h · 72h+)**.
   - **10 Fiches d'Astuces & Bonnes Pratiques** : réserves d’eau et prudence sur l’eau du chauffe-eau, cuisson passive en *Marmite Norvégienne* (-70 % de gaz), lanterne 360° sur bidon d'eau, chauffage d'hiver (*Tente dans le salon*) & prévention mortelle du Monoxyde de Carbone (CO), toilettes sèches à 2 seaux sans chasse d'eau, pièce de monnaie sur glaçon au congélateur, protection contre les surtensions EDF et batterie 12 V automobile.

6. **⚙️ Paramètres, Moniteur Système Temps Réel & Téléchargement Modèles IA (`Paramètres`)**
   - **Moniteur Ressources Système en Temps Réel** : Processeur (CPU), Mémoire RAM, Alimentation/Batterie et État Réseau.
   - **Fiche familiale** conservée dans ce navigateur et non transmise à l’assistant local.
   - **Options Ollama avancées** dans les réglages, avec dialogue facultatif dans IA locale. La connexion du dialogue est limitée à la boucle locale de cet ordinateur, sans envoi du profil familial ; voir [INSTALLATION.md](INSTALLATION.md). Le petit modèle Qwen2.5 0,5B est fourni par la PWA après préparation ; l’option Ollama permet des modèles plus puissants sur ordinateur. Ne pas s’appuyer sur ces modèles pour des décisions médicales ou d’urgence.

---

## Démarrage Rapide (Développement & Production)

```bash
# 1. Installer les dépendances
npm install

# 2. Lancer le serveur local
npm run dev

# 3. Compiler pour la production
npm run build
```

---

## Licence

Copyright © 2026 **LORN Digital Studio**. Tous droits réservés.
