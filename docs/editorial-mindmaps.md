# Cartes mentales éditoriales

Route CRM : `/admin/mindmap`. Le composant partagé reçoit le transport authentifié du CRM. Les données restent privées et séparées par tenant dans `EditorialDocument`, sans toucher aux contacts, abonnements ni réglages marketing.

L’API ajoute `/api/editorial/maps`, `/maps/delete`, `/drafts`, `/drafts/prepare` et `/drafts/delete` sous le même préfixe. Les écritures utilisent le tenant du JWT, un verrou transactionnel sur ce tenant et une révision par document. Les graphes invalides et les écritures périmées sont refusés.

La migration additive est `api/prisma/migrations/20261201_editorial_documents/migration.sql`. Sauvegarder la base avant activation. Sur le VPS Pulse, appliquer uniquement ce SQL ; ne pas lancer toutes les migrations historiques. Le service Railway Suites Mine utilise sa migration de démarrage existante.

Les brouillons éditoriaux forment une bibliothèque de préparation : copie du texte et export Markdown vers les éditeurs de publication existants. Aucun fournisseur de publication ni réglage de facturation n’est modifié.

Validation : build API, tests `editorial`, build Next, tests Firefox du moteur commun. La livraison API Pulse est isolée sur `feat/editorial-api-release`, basée sur la version de production `df93c77`, pour conserver les autres modules actuels du VPS.
