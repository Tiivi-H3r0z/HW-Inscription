# Guide de développement - HW-Inscription

Ce document fournit des informations importantes pour les développeurs et les assistants IA travaillant sur ce projet.

## 📁 Structure du projet

### Architecture générale

```
src/
├── components/
│   ├── activity-card/           # Carte d'activité dans la liste
│   ├── enrollment-modal/        # Modal d'inscription des patients
│   └── patient-card/            # Carte patient dans la vue patient-centric
├── pages/
│   └── patient-list/            # Page principale avec liste des patients
└── app.component.ts             # Composant racine
```

## 🏗️ Architecture du composant enrollment-modal

Le composant `enrollment-modal` a été refactorisé pour améliorer la maintenabilité et suivre les meilleures pratiques Angular modernes.

### Structure des fichiers

```
src/components/enrollment-modal/
├── enrollment-modal.component.ts      # Logique métier (269 lignes)
├── enrollment-modal.component.html    # Template (165 lignes)
├── enrollment-modal.component.scss    # Styles (480 lignes)
└── enrollment-modal.types.ts          # Interfaces et types (36 lignes)
```

### Fichier de types (enrollment-modal.types.ts)

Ce fichier contient toutes les interfaces et types utilisés par le composant :

- **`Patient`** : Représente un patient avec ses informations (nom, prénom, chambre, service, alertes, etc.)
- **`Activity`** : Représente une activité avec sa date, heure, capacité et récurrence
- **`EnrollmentScope`** : Type union définissant la portée de l'inscription (séance unique ou série)

### Composant TypeScript (enrollment-modal.component.ts)

#### Signaux réactifs

Le composant utilise les **signaux Angular** pour la gestion d'état réactive :

- `searchTerm` : Terme de recherche pour filtrer les patients
- `enrollmentType` : Type d'inscription ('single' | 'series')
- `seriesEndCondition` : Condition de fin de série ('by_count' | 'no_end_date')
- `seriesEndDate` : Date de fin de la série
- `seriesSessionCount` : Nombre de séances dans la série

#### Computed signals documentés

Tous les computed signals sont documentés avec des commentaires JSDoc explicatifs :

- **`enrolledCount()`** : Compte le nombre de patients inscrits (affichage badge capacité)
- **`hasChanges()`** : Détecte les modifications pour activer/désactiver le bouton "Confirmer"
- **`recurrenceDescription()`** : Génère la description lisible de la récurrence
- **`enrolledDisplayList()`** : Filtre et trie les patients inscrits selon le terme de recherche

#### Méthodes documentées

Toutes les méthodes publiques et privées ont des commentaires JSDoc :

**Handlers d'événements :**
- `onSearch()` : Gère la recherche de patients
- `onSeriesCountInput()` : Saisie manuelle du nombre de séances
- `onSeriesDateInput()` : Sélection de la date de fin
- `toggleEnrollment()` : Bascule l'inscription d'un patient
- `onConfirm()` : Valide et émet les changements
- `onCancel()` : Ferme la modal sans sauvegarder

**Méthodes de calcul :**
- `updateDateFromCount()` : Calcule la date de fin à partir du nombre de séances
- `updateCountFromDate()` : Calcule le nombre de séances à partir de la date de fin
- `incrementSessions()` : Incrémente le stepper de séances
- `decrementSessions()` : Décrémente le stepper de séances

### Détection de changements

⚠️ **Important** : Le composant n'utilise **PAS** `ChangeDetectionStrategy.OnPush`.

La stratégie OnPush a été retirée car les **signaux Angular gèrent automatiquement la détection de changements**. C'est l'approche moderne recommandée depuis Angular 16+.

```typescript
// ✅ Approche moderne (actuelle)
@Component({
  selector: 'app-enrollment-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './enrollment-modal.component.html',
  styleUrl: './enrollment-modal.component.scss'
})

// ❌ Ancienne approche (évitée)
// changeDetection: ChangeDetectionStrategy.OnPush  // Ne plus utiliser avec les signaux
```

## 🎨 Styles (SCSS)

Le composant utilise **SCSS** (et non CSS) pour bénéficier des fonctionnalités Sass :

- Variables CSS pour la cohérence visuelle
- Nesting pour une meilleure organisation
- Styles modulaires et réutilisables

### Variables CSS utilisées

```css
--card-bg          /* Fond des cartes */
--app-bg           /* Fond de l'application */
--indigo-deep      /* Couleur principale */
--indigo-soft      /* Couleur principale atténuée */
--border-color     /* Bordures */
--text-primary     /* Texte principal */
--text-secondary   /* Texte secondaire */
--error-bg         /* Fond d'erreur */
--error-text       /* Texte d'erreur */
```

## 📝 Conventions de code

### Documentation

- **Tous les computed signals** doivent avoir un commentaire JSDoc expliquant leur rôle
- **Toutes les méthodes publiques** doivent être documentées
- **Les méthodes privées** importantes doivent aussi être documentées

### Organisation des fichiers

- Séparer la logique (`.ts`), le template (`.html`) et les styles (`.scss`)
- Extraire les types et interfaces dans des fichiers `.types.ts` dédiés
- Utiliser des noms de fichiers descriptifs et cohérents

### Signaux Angular

- Privilégier les **signaux** pour la gestion d'état
- Utiliser des **computed signals** pour les valeurs dérivées
- Ne pas utiliser `ChangeDetectionStrategy.OnPush` avec les signaux

## 🔄 Gestion d'état

Le composant utilise un pattern de "copie de travail" pour la gestion d'état :

1. **État initial** : Sauvegardé à l'ouverture de la modal
2. **Copie de travail** : Modifications en temps réel
3. **Détection de changements** : Comparaison initial vs actuel
4. **Confirmation** : Calcul du delta et émission des changements

```typescript
// État initial (immutable)
private initialEnrolledIds = signal<Set<number>>(new Set());

// Copie de travail (mutable)
private workingCopyPatients = signal<Patient[]>([]);

// Détection automatique des changements
hasChanges = computed(() => {
  // Compare initial vs copie de travail
});
```

## 🧪 Tests et compilation

Pour vérifier que tout fonctionne correctement :

```bash
# Développement
npm run dev

# Build de production
npm run build

# Preview production
npm run preview
```

## 📚 Ressources

- [Documentation Angular Signals](https://angular.dev/guide/signals)
- [Angular Change Detection](https://angular.dev/best-practices/runtime-performance)
- [TypeScript JSDoc](https://www.typescriptlang.org/docs/handbook/jsdoc-supported-types.html)

## 🔧 Maintenance

### Ajouter un nouveau champ au Patient

1. Mettre à jour l'interface dans `enrollment-modal.types.ts`
2. Mettre à jour les données mock dans `enrollment-modal.component.ts`
3. Ajuster le template HTML si nécessaire
4. Mettre à jour les styles SCSS pour l'affichage

### Modifier la logique de récurrence

Les calculs de récurrence sont centralisés dans :
- `updateDateFromCount()` : Conversion séances → date
- `updateCountFromDate()` : Conversion date → séances

Actuellement, le système suppose une récurrence **hebdomadaire** (7 jours).

---

**Dernière mise à jour** : 2026-01-30
**Version du refactoring** : v2.0 (séparation complète des responsabilités)
