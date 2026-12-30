# 0005 — Contenu du CV : structuré, bilingue, avec une version en ligne

- **Statut** : Accepté
- **Date** : 2026-12-30

## Contexte

`Resume.content` était un JSON sans forme : rien n'empêchait un contenu vide ou illisible d'être
rendu public. Le site affiche le CV en français et en anglais, dans une mise en page fixe, et un PDF
doit pouvoir en être tiré.

## Options envisagées

### Option A — Texte riche (éditeur libre)

- ✅ Mise en forme libre.
- ❌ Le site et le PDF ne savent plus où est quoi : la mise en page actuelle ne peut pas être reprise.
- ❌ Rien ne garantit que les deux langues disent la même chose.

### Option B — Un CV par langue

- ✅ Modèle simple.
- ❌ Dates, entreprises et technologies à tenir à jour deux fois ; les versions divergent.

### Option C — Un contenu structuré qui porte les deux langues

- ✅ Une seule source pour le site, l'aperçu et le PDF.
- ✅ Les données neutres ne sont saisies qu'une fois ; l'API sait dire quel champ manque, et dans
  quelle langue.
- ❌ Pas de rubrique libre : en ajouter une demande de faire évoluer le schéma.

## Décision

Le contenu suit un schéma Zod versionné de `@repo/contracts` (`resumeContentSchema`, champ
`version`), écrit et lu par l'API, qui le valide.

- Deux niveaux : un **brouillon** peut être incomplet, une **publication** exige un contenu complet
  dans les deux langues (`publishableResumeContentSchema`). Les refus portent un code et le chemin du
  champ.
- Publier copie le brouillon dans `publishedContent`. Les visiteurs ne lisent que cette copie : une
  modification enregistrée n'est en ligne qu'à la publication suivante.
- `revision` augmente à chaque modification. Le studio la renvoie ; l'API répond `409` si le
  brouillon a changé entre-temps, au lieu de l'écraser.
- L'e-mail et le téléphone sont retirés de la réponse publique : ils sont réservés au PDF.

## Conséquences

- Les lignes antérieures se chargent toujours : un contenu vide donne un brouillon vide, un texte libre
  est placé dans la présentation. Marquées publiques sans version en ligne, elles ne sont pas servies.
- Une nouvelle version du format devra convertir les précédentes dans `parseResumeContent`.
- Les dates sont une année ou un mois (`2020`, `09/2020`), lisibles dans les deux langues.
