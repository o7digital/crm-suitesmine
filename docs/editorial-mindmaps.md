# Cartes mentales éditoriales

Route CRM : `/admin/mindmap`. Le composant partagé reçoit le transport authentifié du CRM. Les données restent privées et séparées par tenant dans `EditorialDocument`, sans toucher aux contacts, abonnements ni réglages marketing.

L’API ajoute `/api/editorial/maps`, `/maps/delete`, `/drafts`, `/drafts/prepare` et `/drafts/delete` sous le même préfixe. Les écritures utilisent le tenant du JWT, un verrou transactionnel sur ce tenant et une révision par document. Les graphes invalides et les écritures périmées sont refusés.

La migration additive est `api/prisma/migrations/20261201_editorial_documents/migration.sql`. Sauvegarder la base avant activation. Sur le VPS Pulse, appliquer uniquement ce SQL ; ne pas lancer toutes les migrations historiques. Le service Railway Suites Mine utilise sa migration de démarrage existante.

Les brouillons éditoriaux forment une bibliothèque de préparation : copie du texte et export Markdown vers les éditeurs de publication existants. Aucun fournisseur de publication ni réglage de facturation n’est modifié.

Validation : build API, tests `editorial`, build Next, tests Firefox du moteur commun. La livraison API Pulse est isolée sur `feat/editorial-api-release`, basée sur la version de production `df93c77`, pour conserver les autres modules actuels du VPS.

## Accès payant par client (1 décembre 2026)

`EditorialAccess` est une autorisation privée côté API : sans ligne INCLUDED ou PAID, cartes et brouillons sont bloqués, y compris en appel direct. L'option reste visible avec une demande de tarif à O7 Digital. Aucun prix ni prélèvement automatique n'est ajouté.

Seuls EON NOVA (`229dd065-2d9c-40fd-81e0-04e2ea009412`) et l'espace principal O7 Digital (`690fea34-a741-4579-b732-60cf4ed22f62`) sont inclus sur Pulse. Le tenant unique de Suites Mine (`user_3JOKECwhZc3aS9rOWX0zI7sYzgO`) est inclus dans sa base indépendante. Les autres espaces, dont Nathalie Studio et Neuro Diversa, conservent leurs documents mais restent verrouillés. Les contrôles utilisent les identifiants exacts des espaces et jamais leur nom ou une valeur envoyée par le navigateur.

La route `/admin/mindmap/access` permet à un administrateur du gestionnaire des abonnements de confirmer un règlement reçu (référence obligatoire), puis d'activer le client correspondant. Il peut révoquer cet accès sans effacer les documents. Les clients ne peuvent ni s'activer eux-mêmes ni modifier les accès d'un autre espace. Les accès inclus sont protégés de ces modifications.

Appliquer uniquement la migration additive `20261201_editorial_paid_access` sur le VPS après sauvegarde. Aucun changement des souscriptions, sièges, tarifs ou accès Social. Suites Mine applique la même migration via son démarrage Railway existant. L'inclusion initiale est une opération explicite avec les seuls identifiants indiqués ci-dessus, pas une activation automatique pour tous les espaces.

Vérification : tests des accès, isolation, sauvegarde, révisions et suppression ; builds API/Next/widget ; Firefox vérifie l'éditeur actif, le panneau verrouillé sans lecture des documents et le déblocage après actualisation.
