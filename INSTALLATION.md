# Installer le QG du Sentinel avant une coupure

**L'application complète** : https://loic66600.github.io/Le-QG-du-Sentinel/

1. Avec une connexion stable, ouvrez ce lien sur le téléphone. Android : menu de Chrome, « Ajouter à l’écran d’accueil » ou « Installer ». iPhone : dans Safari, menu Partager puis « Sur l’écran d’accueil ».
2. Ouvrez le QG depuis l’icône, puis **Installer → Préparer le hors-ligne**. Attendez l’indication que le cache de l’application est prêt.
3. Toujours connecté en Wi-Fi, ouvrez **IA locale → Préparer et lancer l’IA intégrée**. Le modèle Qwen2.5 0,5B (~491 Mo) est distribué avec le QG ; prévoyez au moins 550 Mo libres. Attendez l’indication « Modèle chargé et conservé localement ». Aucun Ollama ni compte nécessaire.
4. En mode avion, fermez puis relancez le QG. Vérifiez la carte des grands axes, vos guides et réserves, puis relancez l’IA intégrée et testez une question ordinaire. Les cartes détaillées ou archives Kiwix supplémentaires doivent être préparées séparément. Ne comptez pas sur le modèle pour une urgence.

Le fond géographique intégré contient les principaux axes et villes de métropole, à résolution générale et avec une couverture très limitée en outre-mer ; il n’est pas une carte routière détaillée. Les repères ne garantissent pas la disponibilité ni la potabilité de l’eau. Les secours et consignes officielles priment ; appelez le 15 ou le 112 en cas d’urgence en France. La fiche HTML expérimentale n’est pas le QG complet. Répétez les vérifications après chaque mise à jour ; les données et le cache peuvent être effacés par le navigateur.

Ce parcours doit encore être validé sur de vrais appareils Android et iPhone avant toute promesse commerciale.

## Modèle plus puissant facultatif sur ordinateur

- Installez [Ollama depuis le site officiel](https://ollama.com/download) et téléchargez par exemple `ollama pull smollm2:1.7b` tant que vous avez internet. Désactivez [les fonctions cloud Ollama](https://docs.ollama.com/faq) pour un usage strictement local.
- L’API doit écouter uniquement sur la boucle locale de votre ordinateur. Si le navigateur refuse l’origine, autorisez uniquement `https://loic66600.github.io` dans `OLLAMA_ORIGINS` (ne pas ouvrir le port au réseau ni autoriser toutes les origines). Depuis le QG, ouvrez IA locale → Détecter Ollama local. Les modèles compatibles installés apparaissent.
- Faites une requête ordinaire, puis déconnectez internet et refaites l’essai sur cet ordinateur. Le navigateur doit permettre les connexions à localhost ; dans le cas contraire utilisez la recherche intégrée. Le dialogue est facultatif, non validé pour les décisions médicales ou d’urgence, et ne fonctionne pas de lui-même sur un téléphone dépourvu de moteur local.
