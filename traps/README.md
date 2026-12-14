# TRAPS 2.0 · démonstration web APK160

**Lien conservé : https://sdebliquy35-source.github.io/jugement-traps-demo/traps/**

Adaptation pour navigateur du parcours de l’APK160 publiée. Elle reste indépendante des applications de course : toutes les saisies, fiches, messages et indications de réception sont fictifs et locaux.

## Essayer la saisie actuelle

1. Choisir Slalom, un poste transmetteur ou des portes de juge déporté, puis saisir un nom fictif.
2. La présentation initiale utilise les boutons noirs **50, 2 et 0**. Une autre valeur remplace la précédente par un appui court. Retoucher la valeur choisie propose cette valeur ou le blanc pour effacer.
3. Le menu ☰ propose aussi le mode **Fiches** : dessiner dans la case blanche lance la reconnaissance ; un appui sans tracé ouvre la palette 0/2/50/blanc. Les signes ambigus restent à confirmer. Un choix de présentation déjà enregistré est conservé.
4. Toucher le numéro d’une porte renseignée pour justifier immédiatement cette porte, sans attendre la saisie des autres portes.
5. Le schéma est en haut, les notes en dessous. La croix rouge est à côté de la pénalité. Pour 50, **AB** se trouve entre le schéma et les notes.
6. **Annuler le trait, Clavier, Audio et Valider restent fixes en bas.** Le second Valider est en haut. Le curseur vertical sensible et les flèches permettent de défiler ; le côté gauche/droite se choisit dans ☰, aussi pour le JA. Deux doigts permettent de défiler sans écrire.
7. Le haut active le dessin, le bas active les notes. Annuler le trait concerne la zone active. Le clavier conduit directement aux notes.
8. Valider sauvegarde et revient à la saisie. Un 2/50 sans contenu reste **À justifier** ; aucune fiche vide n’est créée. L’œil ouvre une consultation : Revenir ne réarme aucun envoi.
9. Flèches, liste ou swipe au doigt sur la barre du dossard permettent de changer de dossard. La liste s’ouvre au dossard affiché, tout en conservant tous les dossards.

## Délais illustrés

La réception est **simulée dans ce navigateur**, sans transport ni ACK réel.

- Pénalités : fenêtre fixe de **3 secondes par lot de dossard**. Les corrections remplacent la valeur sans repousser l’échéance. Elles continuent à être traitées pendant l’ouverture d’une justification.
- Justifications : attente séparée de **20 secondes par porte après Valider**. Une réouverture suspend l’envoi ; le retour relance 20 secondes. Une fiche reçue inchangée n’est pas renvoyée. L’effacement volontaire d’un ancien contenu est conservé comme effacement.
- Une correction de pénalité après réception crée un nouveau lot ; les anciennes justifications de cette porte ne sont pas réutilisées.
- Après une arrivée enregistrée dans cet essai, pénalité et justification se protègent ensemble à **10 minutes**. La consultation reste possible et un brouillon non validé n’est pas promu au verrouillage.

Le panneau « Votre essai » ou le menu permettent de simuler une coupure Wi-Fi et sa fin. Les saisies et annulations restent locales et les indications de réception reprennent après rétablissement. Cette simulation ne reproduit pas l’ordonnanceur, les crédits de reprise ou la charge d’un vrai Jugement.

## Signaux, messages et fonctions

- Une absence ou un dessalage s’annule en touchant le **bandeau**, y compris pendant une coupure fictive ; la saisie est réactivée immédiatement.
- La bulle jaune ouvre les appels au **Secrétariat et Juge Arbitre** : « J’ai besoin d’être un peu remplacé », problème TRAPS, autre matériel, ou texte libre de 1 à 49 caractères. Aucun appel n’est envoyé hors de cette page.
- Le courrier rouge remplace le i pour un message reçu. Après lecture, le pouce jaune avec un point d’interrogation gris reste jusqu’à confirmation de l’action.
- « Illustrer un refus » utilise une pénalité déjà saisie. Un triangle indique le nouveau refus ; lire son dossard, sa porte, sa valeur et son motif remet le i. Un refus simulé n’est pas une réception.
- Le JA consulte les fiches locales, sans bulle d’appel ni accès aux chronos. Les messages d’exemple du JA ne sont pas proposés aux fonctions Chrono.
- Chrono départ/arrivée et Time Trial Cross restent disponibles : saisie manuelle uniquement. Aucun compétiteur, chrono ou pénalité n’est généré automatiquement.

Slalom : 30 dossards, 10 portes ; postes 1–5, 6–8 et 9–10 ; portes rouges 3, 4, 7 et 10. Cross : 10 dossards, contrôles START, 1, E et 2. Le choix Déporté illustre l’affectation des portes sur ce téléphone fictif ; il ne connecte pas plusieurs appareils indépendants.

## Sauvegarde et confidentialité

Les anciennes données de la démo et le choix Fiches/Boutons restent compatibles : aucune remise à zéro automatique. La clé de stockage reste `traps-web-test-v1`. Les brouillons sont distincts des justifications validées. Le stockage privé ou son effacement peut supprimer les données ; un stockage plein affiche un avertissement.

Audio facultatif, local, limité à 60 secondes ; le navigateur demande lui-même l’accès au microphone. Sans permission, le dessin et le clavier restent disponibles. Aucun audio n’est transcrit ou envoyé.

La CSP conserve **connect-src 'none'**. Pas de connexion à Jugement, CompetFFCK, Manager, aux téléphones ou à la démo Jugement voisine. Pas de clé, configuration réelle, base ou APK dans ce site. Les gestes d’un navigateur peuvent différer d’Android ; ce site ne valide pas le réseau, les protections ou les ACK des applications de course.

## Maintenance privée

Source canonique `TRAPS/Demo-TRAPS/`. Le modèle pur est dans `dist/model.js` ; `current.js/current.css` adaptent le socle de démonstration au parcours APK160. Contrôle : `node test.cjs`, puis essais navigateur des parcours et du format téléphone.

Publier uniquement `dist/` sous `traps/` du dépôt public existant `sdebliquy35-source/jugement-traps-demo`, en conservant tous les fichiers Jugement à la racine et les réglages Pages. Les ressources portent la révision `160-1`. Aucun changement du code Android/Jugement de course n’est nécessaire.
