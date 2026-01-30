import { Component, signal, computed, output, effect, input, untracked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Patient, Activity, EnrollmentScope } from './enrollment-modal.types';

@Component({
  selector: 'app-enrollment-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './enrollment-modal.component.html',
  styleUrl: './enrollment-modal.component.scss'
})
export class EnrollmentModalComponent {
  activity = input.required<Activity>();
  focusPatient = input<Patient | null>(null);
  close = output<void>();
  confirm = output<{ enrolled: number[], unenrolled: number[], scope: EnrollmentScope }>();

  // --- MOCK DATA ---
  private initialPatients: Patient[] = [
      { id: 1, lastName: 'BLOT', firstName: 'MARCELLE', name: 'BLOT, MARCELLE', gender: 'F', birthDate: '15/05/1945', room: 'CH 201', sector: 'Secteur A', service: 'MEDECINE', responsibleDoctor: 'VIEUX PATRICE', alerts: [], isEnrolled: true },
      { id: 2, lastName: 'BONNEL', firstName: 'FRANCINE', name: 'BONNEL, FRANCINE', gender: 'F', birthDate: '22/09/1952', room: 'CH 202', sector: 'Secteur B', service: 'CHIRURGIE', responsibleDoctor: 'AIEM ALAIN', alerts: [{ icon: 'Cardio', color: 'orange', tooltip: 'Surveillance cardiaque'}], isEnrolled: true },
      { id: 3, lastName: 'BOUDIAR', firstName: 'CHRISTIAN', name: 'BOUDIAR, CHRISTIAN', gender: 'M', birthDate: '01/01/1960', room: 'CH 203', sector: 'Secteur A', service: 'PEDIATRIE', responsibleDoctor: 'DUPONT MARIE', alerts: [], isEnrolled: true },
      { id: 4, lastName: 'BLANCHARD', firstName: 'JOSETTE', name: 'BLANCHARD, JOSETTE', gender: 'F', birthDate: '12/03/1938', room: 'CH 301', sector: 'Secteur C', service: 'GERIATRIE', responsibleDoctor: 'MARTIN LUC', alerts: [{ icon: 'Chute', color: '#D32F2F', tooltip: 'Risque de chute élevé'}], isEnrolled: true },
      { id: 5, lastName: 'BONNEL', firstName: 'REGINE', name: 'BONNEL, REGINE', gender: 'F', birthDate: '30/07/1948', room: 'CH 302', sector: 'Secteur B', service: 'MEDECINE', responsibleDoctor: 'VIEUX PATRICE', alerts: [], isEnrolled: true },
      { id: 6, lastName: 'BRETEZ', firstName: 'HELENE', name: 'BRETEZ, HELENE', gender: 'F', birthDate: '18/11/1955', room: 'CH 303', sector: 'Secteur A', service: 'CHIRURGIE', responsibleDoctor: 'AIEM ALAIN', alerts: [], isEnrolled: false },
      { id: 7, lastName: 'BOUCHIKHCHAME', firstName: 'HELENE', name: 'BOUCHIKHCHAME, HELENE', gender: 'F', birthDate: '05/02/1963', room: 'CH 401', sector: 'Secteur C', service: 'PEDIATRIE', responsibleDoctor: 'DUPONT MARIE', alerts: [], isEnrolled: false },
      { id: 8, lastName: 'BAETZ', firstName: 'NICOLE', name: 'BAETZ, NICOLE', gender: 'F', birthDate: '25/08/1949', room: 'CH 402', sector: 'Secteur B', service: 'GERIATRIE', responsibleDoctor: 'MARTIN LUC', alerts: [{ icon: 'Allergie', color: 'goldenrod', tooltip: 'Allergies connues'}], isEnrolled: false },
  ];

  private workingCopyPatients = signal<Patient[]>([]);
  
  // --- INITIAL STATE FOR CHANGE TRACKING ---
  private initialEnrolledIds = signal<Set<number>>(new Set());
  private initialScope = signal({
    enrollmentType: 'single' as 'single' | 'series',
    seriesSessionCount: 3,
    seriesEndDate: '',
    seriesEndCondition: 'by_count' as 'by_count' | 'no_end_date'
  });

  // --- CURRENT STATE MANAGEMENT ---
  searchTerm = signal('');
  enrollmentType = signal<'single' | 'series'>('single');
  seriesEndCondition = signal<'by_count' | 'no_end_date'>('by_count');
  seriesEndDate = signal('');
  seriesSessionCount = signal<number>(3);

  /**
   * Compte le nombre total de patients actuellement inscrits à l'activité.
   * Utilisé pour afficher le badge de capacité (ex: "5 / 12 inscrits").
   */
  enrolledCount = computed(() => this.workingCopyPatients().filter(p => p.isEnrolled).length);

  /**
   * Détecte si des modifications ont été effectuées depuis l'ouverture de la modal.
   * Compare l'état actuel avec l'état initial :
   * - Liste des patients inscrits/désinscrits
   * - Options de récurrence (type, nombre de séances, date de fin)
   * Désactive le bouton "Confirmer" si aucune modification n'a été faite.
   */
  hasChanges = computed(() => {
    const currentEnrolled = new Set(this.workingCopyPatients().filter(p => p.isEnrolled).map(p => p.id));
    const initialEnrolled = this.initialEnrolledIds();

    if (currentEnrolled.size !== initialEnrolled.size) return true;
    for (const id of currentEnrolled) {
      if (!initialEnrolled.has(id)) return true;
    }

    if (this.activity().isRecurring) {
      const init = this.initialScope();
      if (this.enrollmentType() !== init.enrollmentType) return true;
      if (this.enrollmentType() === 'series') {
        if (this.seriesEndCondition() !== init.seriesEndCondition) return true;
        if (this.seriesEndCondition() === 'by_count') {
          if (this.seriesSessionCount() !== init.seriesSessionCount) return true;
          if (this.seriesEndDate() !== init.seriesEndDate) return true;
        }
      }
    }

    return false;
  });

  /**
   * Génère la description lisible de la récurrence de l'activité.
   * Format : "Répété tous les [jour]s à [heure]"
   * Exemple : "Répété tous les lundis à 14:30"
   */
  recurrenceDescription = computed(() => {
      if (!this.activity().isRecurring) return '';
      const day = this.activity().start.toLocaleDateString('fr-FR', { weekday: 'long' });
      const time = this.activity().start.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
      return `Répété tous les ${day}s à ${time}`;
  });

  /**
   * Retourne la liste filtrée et triée des patients inscrits pour l'affichage.
   * - Filtre par terme de recherche (nom, prénom)
   * - Trie alphabétiquement par nom complet
   * Réactif au signal searchTerm pour mettre à jour l'affichage en temps réel.
   */
  enrolledDisplayList = computed(() => {
    const term = this.searchTerm().toLowerCase();
    const list = this.workingCopyPatients().filter(p => p.isEnrolled);

    const filtered = term ? list.filter(p =>
      (p.lastName.toLowerCase() + ' ' + p.firstName.toLowerCase()).includes(term) ||
      p.name.toLowerCase().includes(term)
    ) : list;

    return filtered.sort((a, b) => a.name.localeCompare(b.name));
  });

  constructor() {
    effect(() => {
      const fp = this.focusPatient();
      const allPatients = fp ? [...this.initialPatients, fp] : [...this.initialPatients];
      const patientsCopy = allPatients.map(p => ({...p, alerts: [...p.alerts]}));
      this.workingCopyPatients.set(patientsCopy);

      untracked(() => {
        // Init end date based on default count
        this.updateDateFromCount(this.seriesSessionCount());

        this.initialEnrolledIds.set(new Set(patientsCopy.filter(p => p.isEnrolled).map(p => p.id)));
        this.initialScope.set({
          enrollmentType: this.enrollmentType(),
          seriesSessionCount: this.seriesSessionCount(),
          seriesEndDate: this.seriesEndDate(),
          seriesEndCondition: this.seriesEndCondition()
        });
      });
    });
  }

  /**
   * Handler pour la barre de recherche.
   * Met à jour le signal searchTerm qui déclenche automatiquement
   * le recalcul de enrolledDisplayList.
   */
  onSearch(event: Event) {
    this.searchTerm.set((event.target as HTMLInputElement).value);
  }

  /**
   * Calcule la date de fin de série à partir du nombre de séances.
   * Suppose une récurrence hebdomadaire (7 jours entre chaque séance).
   * Met à jour le signal seriesEndDate avec la date calculée.
   */
  private updateDateFromCount(count: number) {
    const start = this.activity().start;
    const end = new Date(start);
    // Assuming weekly recurrence
    end.setDate(start.getDate() + (count - 1) * 7);
    this.seriesEndDate.set(end.toISOString().split('T')[0]);
  }

  /**
   * Calcule le nombre de séances à partir de la date de fin sélectionnée.
   * Suppose une récurrence hebdomadaire pour calculer le nombre total de séances.
   * Met à jour le signal seriesSessionCount avec le nombre calculé (minimum 1).
   */
  private updateCountFromDate(dateStr: string) {
    const start = this.activity().start;
    const end = new Date(dateStr);
    const diffInMs = end.getTime() - start.getTime();
    const diffInDays = diffInMs / (1000 * 60 * 60 * 24);
    const count = Math.max(1, Math.floor(diffInDays / 7) + 1);
    this.seriesSessionCount.set(count);
  }

  /**
   * Incrémente le nombre de séances d'une unité.
   * Déclenche automatiquement le recalcul de la date de fin correspondante.
   * Utilisé par le bouton "+" du stepper.
   */
  incrementSessions() {
    const newCount = this.seriesSessionCount() + 1;
    this.seriesSessionCount.set(newCount);
    this.updateDateFromCount(newCount);
  }

  /**
   * Décrémente le nombre de séances d'une unité (minimum 1).
   * Déclenche automatiquement le recalcul de la date de fin correspondante.
   * Utilisé par le bouton "-" du stepper.
   */
  decrementSessions() {
    const newCount = Math.max(1, this.seriesSessionCount() - 1);
    this.seriesSessionCount.set(newCount);
    this.updateDateFromCount(newCount);
  }

  /**
   * Handler pour la saisie manuelle du nombre de séances.
   * Valide que la valeur est au minimum 1, puis recalcule la date de fin.
   */
  onSeriesCountInput(event: Event) {
    const count = Math.max(1, +(event.target as HTMLInputElement).value);
    this.seriesSessionCount.set(count);
    this.updateDateFromCount(count);
  }

  /**
   * Handler pour la sélection de la date de fin de série.
   * Recalcule automatiquement le nombre de séances correspondant.
   */
  onSeriesDateInput(event: Event) {
    const dateStr = (event.target as HTMLInputElement).value;
    if (!dateStr) return;
    this.seriesEndDate.set(dateStr);
    this.updateCountFromDate(dateStr);
  }

  /**
   * Bascule l'état d'inscription d'un patient (inscrit ↔ non inscrit).
   * Met à jour la copie de travail sans modifier les données initiales.
   * Utilisé par les boutons "Ajouter" et "Supprimer" de la liste.
   */
  toggleEnrollment(patientId: number) {
    this.workingCopyPatients.update(patients =>
      patients.map(p => p.id === patientId ? { ...p, isEnrolled: !p.isEnrolled } : p)
    );
  }

  /**
   * Confirme les modifications et émet l'événement avec les changements.
   * Détermine quels patients ont été ajoutés/retirés depuis l'état initial.
   * Construit le scope d'inscription selon les options de récurrence sélectionnées.
   * N'émet rien si aucune modification n'a été faite.
   */
  onConfirm() {
    if (!this.hasChanges()) return;

    const fp = this.focusPatient();
    const initialPlusFocus = fp ? [...this.initialPatients, fp] : this.initialPatients;
    const initialStateMap = new Map(initialPlusFocus.map(p => [p.id, p.isEnrolled]));

    const enrolled: number[] = [];
    const unenrolled: number[] = [];

    this.workingCopyPatients().forEach(p => {
        const initial = initialStateMap.get(p.id);
        if (p.isEnrolled && !initial) enrolled.push(p.id);
        else if (!p.isEnrolled && initial) unenrolled.push(p.id);
    });

    let scope: EnrollmentScope;
    if (!this.activity().isRecurring || this.enrollmentType() === 'single') {
        scope = { type: 'this_event_only' };
    } else {
        if (this.seriesEndCondition() === 'no_end_date') {
            scope = { type: 'this_and_future', endCondition: { type: 'no_end_date' }};
        } else {
            scope = { type: 'this_and_future', endCondition: { type: 'by_count', count: this.seriesSessionCount() } };
        }
    }

    this.confirm.emit({ enrolled, unenrolled, scope });
  }

  /**
   * Annule les modifications et ferme la modal sans sauvegarder.
   */
  onCancel() {
    this.close.emit();
  }
}
