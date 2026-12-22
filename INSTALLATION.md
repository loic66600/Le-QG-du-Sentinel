# Installer le QG du Sentinel avant une coupure

**L'application complète** : https://loic66600.github.io/Le-QG-du-Sentinel/

1. Avec une connexion Wi-Fi stable, ouvrez ce lien sur le téléphone. Cliquez **Préparer le QG complet et son IA**. L’installation configure l’application et son modèle Qwen2.5 0,5B (~491 Mo ; prévoir 550 Mo libres) en une seule fois.
2. Attendez **Application et IA préparées hors connexion**. Android : menu Chrome, « Installer ». iPhone : Safari, menu Partager puis « Sur l’écran d’accueil ».
3. Ouvrez le QG depuis l’icône et **IA locale** : le modèle se charge automatiquement sans autre téléchargement, Ollama ou compte. Sur un téléphone lent, une réponse générée peut prendre du temps ; les fiches du QG restent accessibles.
4. Avant le mode avion, dans Carte → Carte détaillée hors ligne, téléchargez le ZIP France (~2,93 Go) ou votre région puis importez-le dans le QG. En mode avion, fermez puis relancez le QG. Vérifiez rues et bâtiments en zoomant sur la zone importée, guides, réserves et IA. Les archives Kiwix supplémentaires sont préparées séparément. Ne comptez pas sur le modèle pour une urgence.

Le fond de secours intégré contient les grands axes et villes, pas les rues ni bâtiments. Importer la carte vectorielle détaillée avant la coupure est donc essentiel pour se repérer en ville. Les repères ne garantissent pas la disponibilité ni la potabilité de l’eau. Les secours et consignes officielles priment ; appelez le 15 ou le 112 en cas d’urgence en France. La fiche HTML expérimentale n’est pas le QG complet. Répétez les vérifications après chaque mise à jour ; les données et le cache peuvent être effacés par le navigateur.

Ce parcours doit encore être validé sur de vrais appareils Android et iPhone avant toute promesse commerciale.

## Modèle plus puissant facultatif sur ordinateur

- Installez [Ollama depuis le site officiel](https://ollama.com/download) et téléchargez par exemple `ollama pull smollm2:1.7b` tant que vous avez internet. Désactivez [les fonctions cloud Ollama](https://docs.ollama.com/faq) pour un usage strictement local.
- L’API doit écouter uniquement sur la boucle locale de votre ordinateur. Si le navigateur refuse l’origine, autorisez uniquement `https://loic66600.github.io` dans `OLLAMA_ORIGINS` (ne pas ouvrir le port au réseau ni autoriser toutes les origines). Depuis le QG, ouvrez IA locale → Détecter Ollama local. Les modèles compatibles installés apparaissent.
- Faites une requête ordinaire, puis déconnectez internet et refaites l’essai sur cet ordinateur. Le navigateur doit permettre les connexions à localhost ; dans le cas contraire utilisez la recherche intégrée. Le dialogue est facultatif, non validé pour les décisions médicales ou d’urgence, et ne fonctionne pas de lui-même sur un téléphone dépourvu de moteur local.
