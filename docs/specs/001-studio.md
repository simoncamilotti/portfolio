# 001 — Studio : CV et projets

- **Milestone** : Studio
- **Mise à jour** : 2026-12-30

> Une spec décrit la fonctionnalité **telle qu'elle est construite** : elle évolue avec le code,
> dans les mêmes PR. Les critères cochés sont livrés ; les autres sont décrits par leur issue.

## Résumé

Le studio permet de tenir à jour le site public sans toucher au code : écrire un CV en français et
en anglais, le relire, le mettre en ligne, le télécharger en PDF, l'envoyer par un lien privé, et
présenter les projets avec leur image.

## Vocabulaire

- **CV** : un document du studio. Il porte ses deux langues, éditées côte à côte.
- **Brouillon** : le contenu enregistré dans le studio. Il peut être incomplet.
- **Version en ligne** : copie du brouillon faite au moment de publier. C'est elle que voient les
  visiteurs ; continuer à modifier le brouillon ne la change pas.
- **CV publié** : le CV affiché sur le site. Il y en a un au plus.
- **CV partagé** : un CV accessible par un lien privé, publié ou non.

## Parcours utilisateur

1. À la première visite, l'administrateur importe le CV actuel du site : un CV rempli dans les deux
   langues est créé.
2. Il l'ouvre, modifie les rubriques, ajoute ou déplace une expérience, regarde l'aperçu.
3. Il enregistre (bouton ou `Ctrl+S`). Le site n'a pas changé.
4. Il publie. S'il manque quelque chose, le studio liste les champs à compléter et y mène.
5. Le visiteur voit le CV dans sa langue et télécharge le PDF correspondant.
6. L'administrateur crée un lien de partage pour un autre CV, l'envoie, puis le révoque.
7. Il ajoute un projet avec une image ; la carte du projet apparaît sur le site.

## Critères d'acceptation

### Contenu et API

- [x] Un brouillon incomplet s'enregistre ; un contenu mal formé est refusé.
- [x] Publier un CV incomplet est refusé, avec la liste des champs et de leur langue.
- [x] Modifier le brouillon d'un CV publié ne change pas la version en ligne.
- [x] Un CV ancien, au contenu vide ou en texte libre, se charge toujours.
- [x] Enregistrer par-dessus une modification faite ailleurs est refusé, au lieu de l'écraser.
- [x] L'e-mail et le téléphone ne figurent pas dans la réponse publique : ils ne sont que dans le PDF.

### Éditeur

- [ ] Toutes les rubriques s'éditent ; les textes traduits sont côte à côte.
- [ ] Les éléments d'une liste s'ajoutent, se retirent et se déplacent, au clavier aussi.
- [ ] L'état est toujours visible : enregistré, modifié, en cours, en échec.
- [ ] Quitter la page avec des modifications demande une confirmation ; elles sont retrouvées après
      une fermeture brutale ou une session expirée.
- [ ] Une erreur désigne le champ et la langue, et un clic y mène.
- [ ] L'aperçu est le rendu du site public, dans les deux langues.

### Import

- [ ] Le CV importé reprend les textes du site, mot pour mot, dans les deux langues.

### Site public

- [ ] Le site affiche la version en ligne, dans la langue du visiteur.
- [ ] Sans CV publié, ou si l'API ne répond pas, il affiche les textes livrés avec le site.

### PDF

- [ ] Le PDF est produit à partir de la version en ligne, dans la langue demandée.
- [ ] Le PDF livré avec le site reste proposé quand le CV vient des textes livrés.

### Projets

- [ ] Une image s'ajoute depuis le studio ; elle est vérifiée, redimensionnée et débarrassée de ses
      métadonnées. Une adresse externe reste possible.
- [ ] Le site affiche chaque projet dans une carte : image, description, étiquettes, liens.

### Partage

- [ ] Le lien ouvre une page en lecture seule, non indexée ; révoqué, il ne fonctionne plus, et le
      suivant est différent.

### Accueil et accès

- [ ] L'accueil montre le CV publié, les brouillons, les projets et les raccourcis.
- [ ] Le studio peut être réservé à un rôle.

## Hors périmètre

- Texte libre et mise en page du CV : le formulaire est structuré, le site et le PDF décident de la
  présentation.
- Portrait : il est livré avec le site.
- Historique des versions : seuls le brouillon et la version en ligne sont gardés.

## Notes techniques

Complétées par les PR de chaque livraison.

- Contenu du CV : `libs/shared/contracts/src/lib/schemas/resume-content.schema.ts`
  ([ADR 0005](../adr/0005-structured-resume-content.md)).

| Route                           | Accès  | Rôle                                                                   |
| ------------------------------- | ------ | ---------------------------------------------------------------------- |
| `GET /api/resumes/public`       | public | Version en ligne du CV publié, `404` s'il n'y en a pas                 |
| `PATCH /api/resumes/:id`        | studio | Enregistre le brouillon ; `409` si `revision` n'est plus la bonne      |
| `PATCH /api/resumes/:id/public` | studio | Publie le brouillon ou retire le CV du site ; `400` s'il est incomplet |
