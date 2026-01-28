
import { Component, ChangeDetectionStrategy, signal, computed, output, effect, input, untracked } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface Patient {
  id: number;
  lastName: string;
  firstName: string;
  name: string; // Kept as "LASTNAME, FIRSTNAME" for sorting
  gender: 'M' | 'F';
  birthDate: string; // DD/MM/YYYY
  room: string;
  sector: string;
  service: string;
  responsibleDoctor: string;
  alerts: { icon: string; color: string; tooltip: string }[]; // Using text-based icons
  isEnrolled: boolean;
}

export interface Activity {
  name: string;
  date: string; // Formatted date string for display
  time: string;
  start: Date; // Raw start date object for logic
  capacity: number;
  isRecurring: boolean;
  recurrenceEndDate?: Date;
}

export type EnrollmentScope = 
  | { type: 'this_event_only' }
  | { type: 'this_and_future', endCondition: 
      | { type: 'indefinite' }
      | { type: 'by_date', date: string }
      | { type: 'by_count', count: number }
    };

@Component({
  selector: 'app-enrollment-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './enrollment-modal.component.html',
  styleUrls: ['./enrollment-modal.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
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
      { id: 9, lastName: 'DUPONT', firstName: 'JEAN', name: 'DUPONT, JEAN', gender: 'M', birthDate: '10/10/1970', room: 'CH 403', sector: 'Secteur A', service: 'MEDECINE', responsibleDoctor: 'VIEUX PATRICE', alerts: [], isEnrolled: false },
      { id: 10, lastName: 'MARTIN', firstName: 'ALINE', name: 'MARTIN, ALINE', gender: 'F', birthDate: '03/04/1982', room: 'CH 501', sector: 'Secteur C', service: 'CHIRURGIE', responsibleDoctor: 'AIEM ALAIN', alerts: [], isEnrolled: false },
      { id: 11, lastName: 'ADAM', firstName: 'PIERRE', name: 'ADAM, PIERRE', gender: 'M', birthDate: '14/07/1990', room: 'CH 101', sector: 'Secteur A', service: 'PEDIATRIE', responsibleDoctor: 'DUPONT MARIE', alerts: [], isEnrolled: false },
      { id: 12, lastName: 'AUBERT', firstName: 'MARIE', name: 'AUBERT, MARIE', gender: 'F', birthDate: '19/06/1958', room: 'CH 102', sector: 'Secteur B', service: 'GERIATRIE', responsibleDoctor: 'MARTIN LUC', alerts: [], isEnrolled: false },
      { id: 13, lastName: 'CARON', firstName: 'JULIEN', name: 'CARON, JULIEN', gender: 'M', birthDate: '23/12/1975', room: 'CH 103', sector: 'Secteur C', service: 'MEDECINE', responsibleDoctor: 'VIEUX PATRICE', alerts: [], isEnrolled: false },
      { id: 14, lastName: 'CHARPENTIER', firstName: 'ANNE', name: 'CHARPENTIER, ANNE', gender: 'F', birthDate: '02/11/1965', room: 'CH 104', sector: 'Secteur A', service: 'CHIRURGIE', responsibleDoctor: 'AIEM ALAIN', alerts: [{ icon: 'Allergie', color: 'goldenrod', tooltip: 'Allergies connues'}], isEnrolled: false },
      { id: 15, lastName: 'CLEMENT', firstName: 'LUC', name: 'CLEMENT, LUC', gender: 'M', birthDate: '28/01/1988', room: 'CH 105', sector: 'Secteur B', service: 'PEDIATRIE', responsibleDoctor: 'DUPONT MARIE', alerts: [], isEnrolled: false },
      { id: 16, lastName: 'ETIENNE', firstName: 'CHLOE', name: 'ETIENNE, CHLOE', gender: 'F', birthDate: '09/09/1999', room: 'CH 210', sector: 'Secteur C', service: 'GERIATRIE', responsibleDoctor: 'MARTIN LUC', alerts: [], isEnrolled: false },
      { id: 17, lastName: 'EVRARD', firstName: 'THOMAS', name: 'EVRARD, THOMAS', gender: 'M', birthDate: '11/08/1978', room: 'CH 211', sector: 'Secteur A', service: 'MEDECINE', responsibleDoctor: 'VIEUX PATRICE', alerts: [], isEnrolled: false },
      { id: 18, lastName: 'FABRE', firstName: 'LAURA', name: 'FABRE, LAURA', gender: 'F', birthDate: '13/05/1992', room: 'CH 212', sector: 'Secteur B', service: 'CHIRURGIE', responsibleDoctor: 'AIEM ALAIN', alerts: [], isEnrolled: false },
      { id: 19, lastName: 'FAVRE', firstName: 'ANTOINE', name: 'FAVRE, ANTOINE', gender: 'M', birthDate: '07/04/1969', room: 'CH 213', sector: 'Secteur C', service: 'PEDIATRIE', responsibleDoctor: 'DUPONT MARIE', alerts: [], isEnrolled: false },
      { id: 20, lastName: 'GARNIER', firstName: 'CAMILLE', name: 'GARNIER, CAMILLE', gender: 'F', birthDate: '16/02/1980', room: 'CH 304', sector: 'Secteur A', service: 'GERIATRIE', responsibleDoctor: 'MARTIN LUC', alerts: [], isEnrolled: false },
      { id: 21, lastName: 'GAUTHIER', firstName: 'LEA', name: 'GAUTHIER, LEA', gender: 'F', birthDate: '21/10/1995', room: 'CH 305', sector: 'Secteur B', service: 'MEDECINE', responsibleDoctor: 'VIEUX PATRICE', alerts: [{ icon: 'Chute', color: '#D32F2F', tooltip: 'Risque de chute élevé'}], isEnrolled: false },
      { id: 22, lastName: 'GUERIN', firstName: 'HUGO', name: 'GUERIN, HUGO', gender: 'M', birthDate: '24/03/1973', room: 'CH 306', sector: 'Secteur C', service: 'CHIRURGIE', responsibleDoctor: 'AIEM ALAIN', alerts: [], isEnrolled: false },
      { id: 23, lastName: 'HENRY', firstName: 'MANON', name: 'HENRY, MANON', gender: 'F', birthDate: '26/06/1987', room: 'CH 404', sector: 'Secteur A', service: 'PEDIATRIE', responsibleDoctor: 'DUPONT MARIE', alerts: [], isEnrolled: false },
      { id: 24, lastName: 'HERVE', firstName: 'LOUIS', name: 'HERVE, LOUIS', gender: 'M', birthDate: '29/08/1953', room: 'CH 405', sector: 'Secteur B', service: 'GERIATRIE', responsibleDoctor: 'MARTIN LUC', alerts: [], isEnrolled: false },
      { id: 25, lastName: 'HUBERT', firstName: 'EMMA', name: 'HUBERT, EMMA', gender: 'F', birthDate: '30/12/1991', room: 'CH 406', sector: 'Secteur C', service: 'MEDECINE', responsibleDoctor: 'VIEUX PATRICE', alerts: [], isEnrolled: false },
      { id: 26, lastName: 'JACQUET', firstName: 'RAPHAEL', name: 'JACQUET, RAPHAEL', gender: 'M', birthDate: '04/10/1966', room: 'CH 502', sector: 'Secteur A', service: 'CHIRURGIE', responsibleDoctor: 'AIEM ALAIN', alerts: [], isEnrolled: false },
      { id: 27, lastName: 'JOURDAN', firstName: 'JADE', name: 'JOURDAN, JADE', gender: 'F', birthDate: '06/07/2001', room: 'CH 503', sector: 'Secteur B', service: 'PEDIATRIE', responsibleDoctor: 'DUPONT MARIE', alerts: [], isEnrolled: false },
      { id: 28, lastName: 'KLEIN', firstName: 'GABRIEL', name: 'KLEIN, GABRIEL', gender: 'M', birthDate: '08/01/1950', room: 'CH 504', sector: 'Secteur C', service: 'GERIATRIE', responsibleDoctor: 'MARTIN LUC', alerts: [], isEnrolled: false },
      { id: 29, lastName: 'LAMBERT', firstName: 'LOUISE', name: 'LAMBERT, LOUISE', gender: 'F', birthDate: '12/02/1977', room: 'CH 116', sector: 'Secteur A', service: 'MEDECINE', responsibleDoctor: 'VIEUX PATRICE', alerts: [], isEnrolled: false },
      { id: 30, lastName: 'LANGLOIS', firstName: 'ARTHUR', name: 'LANGLOIS, ARTHUR', gender: 'M', birthDate: '15/04/1993', room: 'CH 117', sector: 'Secteur B', service: 'CHIRURGIE', responsibleDoctor: 'AIEM ALAIN', alerts: [{ icon: 'Cardio', color: 'orange', tooltip: 'Surveillance cardiaque'}], isEnrolled: false },
      { id: 31, lastName: 'LE GALL', firstName: 'ALICE', name: 'LE GALL, ALICE', gender: 'F', birthDate: '17/05/1984', room: 'CH 118', sector: 'Secteur C', service: 'PEDIATRIE', responsibleDoctor: 'DUPONT MARIE', alerts: [], isEnrolled: false },
      { id: 32, lastName: 'NGUYEN', firstName: 'MOHAMED', name: 'NGUYEN, MOHAMED', gender: 'M', birthDate: '20/06/1961', room: 'CH 220', sector: 'Secteur A', service: 'GERIATRIE', responsibleDoctor: 'MARTIN LUC', alerts: [], isEnrolled: false },
      { id: 33, lastName: 'NICOLAS', firstName: 'SARAH', name: 'NICOLAS, SARAH', gender: 'F', birthDate: '22/07/1998', room: 'CH 221', sector: 'Secteur B', service: 'MEDECINE', responsibleDoctor: 'VIEUX PATRICE', alerts: [], isEnrolled: false },
      { id: 34, lastName: 'OLIVIER', firstName: 'ADAM', name: 'OLIVIER, ADAM', gender: 'M', birthDate: '25/08/1971', room: 'CH 222', sector: 'Secteur C', service: 'CHIRURGIE', responsibleDoctor: 'AIEM ALAIN', alerts: [], isEnrolled: false },
      { id: 35, lastName: 'PAYET', firstName: 'LINA', name: 'PAYET, LINA', gender: 'F', birthDate: '27/09/1989', room: 'CH 320', sector: 'Secteur A', service: 'PEDIATRIE', responsibleDoctor: 'DUPONT MARIE', alerts: [], isEnrolled: false },
      { id: 36, lastName: 'PERRIN', firstName: 'JULES', name: 'PERRIN, JULES', gender: 'M', birthDate: '01/11/1956', room: 'CH 321', sector: 'Secteur B', service: 'GERIATRIE', responsibleDoctor: 'MARTIN LUC', alerts: [], isEnrolled: false },
      { id: 37, lastName: 'PICARD', firstName: 'ANNA', name: 'PICARD, ANNA', gender: 'F', birthDate: '03/12/1981', room: 'CH 322', sector: 'Secteur C', service: 'MEDECINE', responsibleDoctor: 'VIEUX PATRICE', alerts: [], isEnrolled: false },
      { id: 38, lastName: 'QUENTIN', firstName: 'NOAH', name: 'QUENTIN, NOAH', gender: 'M', birthDate: '05/01/1996', room: 'CH 420', sector: 'Secteur A', service: 'CHIRURGIE', responsibleDoctor: 'AIEM ALAIN', alerts: [], isEnrolled: false },
      { id: 39, lastName: 'RENARD', firstName: 'EVA', name: 'RENARD, EVA', gender: 'F', birthDate: '07/02/1974', room: 'CH 421', sector: 'Secteur B', service: 'PEDIATRIE', responsibleDoctor: 'DUPONT MARIE', alerts: [{ icon: 'Chute', color: '#D32F2F', tooltip: 'Risque de chute élevé'}], isEnrolled: false },
      { id: 40, lastName: 'RICHARD', firstName: 'LIAM', name: 'RICHARD, LIAM', gender: 'M', birthDate: '09/03/1951', room: 'CH 422', sector: 'Secteur C', service: 'GERIATRIE', responsibleDoctor: 'MARTIN LUC', alerts: [], isEnrolled: false },
      { id: 41, lastName: 'ROBERT', firstName: 'MIA', name: 'ROBERT, MIA', gender: 'F', birthDate: '11/04/1986', room: 'CH 520', sector: 'Secteur A', service: 'MEDECINE', responsibleDoctor: 'VIEUX PATRICE', alerts: [], isEnrolled: false },
      { id: 42, lastName: 'SANCHEZ', firstName: 'ETHAN', name: 'SANCHEZ, ETHAN', gender: 'M', birthDate: '13/05/1994', room: 'CH 521', sector: 'Secteur B', service: 'CHIRURGIE', responsibleDoctor: 'AIEM ALAIN', alerts: [], isEnrolled: false },
      { id: 43, lastName: 'SAUVAGE', firstName: 'ROSE', name: 'SAUVAGE, ROSE', gender: 'F', birthDate: '15/06/1968', room: 'CH 522', sector: 'Secteur C', service: 'PEDIATRIE', responsibleDoctor: 'DUPONT MARIE', alerts: [], isEnrolled: false },
      { id: 44, lastName: 'SCHMITT', firstName: 'LEO', name: 'SCHMITT, LEO', gender: 'M', birthDate: '17/07/1959', room: 'CH 125', sector: 'Secteur A', service: 'GERIATRIE', responsibleDoctor: 'MARTIN LUC', alerts: [], isEnrolled: false },
      { id: 45, lastName: 'TESSIER', firstName: 'INES', name: 'TESSIER, INES', gender: 'F', birthDate: '19/08/1983', room: 'CH 126', sector: 'Secteur B', service: 'MEDECINE', responsibleDoctor: 'VIEUX PATRICE', alerts: [], isEnrolled: false },
      { id: 46, lastName: 'THOMAS', firstName: 'GABIN', name: 'THOMAS, GABIN', gender: 'M', birthDate: '21/09/2000', room: 'CH 127', sector: 'Secteur C', service: 'CHIRURGIE', responsibleDoctor: 'AIEM ALAIN', alerts: [], isEnrolled: false },
      { id: 47, lastName: 'TRAN', firstName: 'VICTOR', name: 'TRAN, VICTOR', gender: 'M', birthDate: '23/10/1972', room: 'CH 225', sector: 'Secteur A', service: 'PEDIATRIE', responsibleDoctor: 'DUPONT MARIE', alerts: [], isEnrolled: false },
      { id: 48, lastName: 'ULRICH', firstName: 'AMBRE', name: 'ULRICH, AMBRE', gender: 'F', birthDate: '25/11/1954', room: 'CH 226', sector: 'Secteur B', service: 'GERIATRIE', responsibleDoctor: 'MARTIN LUC', alerts: [], isEnrolled: false },
      { id: 49, lastName: 'VALENTIN', firstName: 'SACHA', name: 'VALENTIN, SACHA', gender: 'M', birthDate: '27/12/1979', room: 'CH 227', sector: 'Secteur C', service: 'MEDECINE', responsibleDoctor: 'VIEUX PATRICE', alerts: [], isEnrolled: false },
      { id: 50, lastName: 'VALLET', firstName: 'ELENA', name: 'VALLET, ELENA', gender: 'F', birthDate: '01/02/1997', room: 'CH 325', sector: 'Secteur A', service: 'CHIRURGIE', responsibleDoctor: 'AIEM ALAIN', alerts: [], isEnrolled: false },
      { id: 51, lastName: 'VERDIER', firstName: 'TOM', name: 'VERDIER, TOM', gender: 'M', birthDate: '03/03/1964', room: 'CH 326', sector: 'Secteur B', service: 'PEDIATRIE', responsibleDoctor: 'DUPONT MARIE', alerts: [], isEnrolled: false },
      { id: 52, lastName: 'WEBER', firstName: 'ZOE', name: 'WEBER, ZOE', gender: 'F', birthDate: '05/04/1957', room: 'CH 327', sector: 'Secteur C', service: 'GERIATRIE', responsibleDoctor: 'MARTIN LUC', alerts: [{ icon: 'Cardio', color: 'orange', tooltip: 'Surveillance cardiaque'}], isEnrolled: false },
      { id: 53, lastName: 'WEISS', firstName: 'AXEL', name: 'WEISS, AXEL', gender: 'M', birthDate: '07/05/1980', room: 'CH 425', sector: 'Secteur A', service: 'MEDECINE', responsibleDoctor: 'VIEUX PATRICE', alerts: [], isEnrolled: false },
      { id: 54, lastName: 'XAVIER', firstName: 'PAUL', name: 'XAVIER, PAUL', gender: 'M', birthDate: '09/06/1962', room: 'CH 426', sector: 'Secteur B', service: 'CHIRURGIE', responsibleDoctor: 'AIEM ALAIN', alerts: [], isEnrolled: false },
      { id: 55, lastName: 'YVON', firstName: 'JULIETTE', name: 'YVON, JULIETTE', gender: 'F', birthDate: '11/07/1994', room: 'CH 427', sector: 'Secteur C', service: 'PEDIATRIE', responsibleDoctor: 'DUPONT MARIE', alerts: [], isEnrolled: false },
      { id: 56, lastName: 'ZIMMER', firstName: 'OSCAR', name: 'ZIMMER, OSCAR', gender: 'M', birthDate: '13/08/1949', room: 'CH 525', sector: 'Secteur A', service: 'GERIATRIE', responsibleDoctor: 'MARTIN LUC', alerts: [], isEnrolled: false },
      { id: 57, lastName: 'LEGRAND', firstName: 'MATHIS', name: 'LEGRAND, MATHIS', gender: 'M', birthDate: '15/09/1976', room: 'CH 130', sector: 'Secteur B', service: 'MEDECINE', responsibleDoctor: 'VIEUX PATRICE', alerts: [], isEnrolled: false },
      { id: 58, lastName: 'GARNIER', firstName: 'LOUNA', name: 'GARNIER, LOUNA', gender: 'F', birthDate: '17/10/1988', room: 'CH 131', sector: 'Secteur C', service: 'CHIRURGIE', responsibleDoctor: 'AIEM ALAIN', alerts: [], isEnrolled: false },
      { id: 59, lastName: 'ROUSSEAU', firstName: 'NOA', name: 'ROUSSEAU, NOA', gender: 'M', birthDate: '19/11/1999', room: 'CH 132', sector: 'Secteur A', service: 'PEDIATRIE', responsibleDoctor: 'DUPONT MARIE', alerts: [], isEnrolled: false },
      { id: 60, lastName: 'POIRIER', firstName: 'ELISE', name: 'POIRIER, ELISE', gender: 'F', birthDate: '21/12/1967', room: 'CH 230', sector: 'Secteur B', service: 'GERIATRIE', responsibleDoctor: 'MARTIN LUC', alerts: [], isEnrolled: false },
  ];

  private workingCopyPatients = signal<Patient[]>([]);
  
  // --- INITIAL STATE FOR CHANGE TRACKING ---
  private initialEnrolledIds = signal<Set<number>>(new Set());
  private initialScope = signal({
    enrollmentType: 'single' as 'single' | 'series',
    seriesEndType: 'indefinite' as 'indefinite' | 'date' | 'count',
    seriesSessionCount: 3,
    seriesEndDate: ''
  });

  // --- CURRENT STATE MANAGEMENT ---
  searchTerm = signal('');
  enrollmentType = signal<'single' | 'series'>('single');
  seriesEndType = signal<'indefinite' | 'date' | 'count'>('indefinite');
  seriesEndDate = signal('');
  seriesSessionCount = signal<number>(3);

  enrolledCount = computed(() => this.workingCopyPatients().filter(p => p.isEnrolled).length);
  
  // --- CHANGE DETECTION LOGIC ---
  hasChanges = computed(() => {
    // 1. Check patient list changes
    const currentEnrolled = new Set(this.workingCopyPatients().filter(p => p.isEnrolled).map(p => p.id));
    const initialEnrolled = this.initialEnrolledIds();
    
    if (currentEnrolled.size !== initialEnrolled.size) return true;
    for (const id of currentEnrolled) {
      if (!initialEnrolled.has(id)) return true;
    }

    // 2. Check scope changes (if recurring)
    if (this.activity().isRecurring) {
      const init = this.initialScope();
      if (this.enrollmentType() !== init.enrollmentType) return true;
      if (this.enrollmentType() === 'series') {
        if (this.seriesEndType() !== init.seriesEndType) return true;
        if (this.seriesEndType() === 'count' && this.seriesSessionCount() !== init.seriesSessionCount) return true;
        if (this.seriesEndType() === 'date' && this.seriesEndDate() !== init.seriesEndDate) return true;
      }
    }

    return false;
  });

  recurrenceDescription = computed(() => {
      if (!this.activity().isRecurring) return '';
      const day = this.activity().start.toLocaleDateString('fr-FR', { weekday: 'long' });
      const time = this.activity().start.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
      return `Répété tous les ${day}s à ${time}`;
  });

  private listSource = computed(() => {
    const fp = this.focusPatient();
    if (fp && !fp.isEnrolled) {
      return this.workingCopyPatients().filter(p => p.id !== fp.id);
    }
    return this.workingCopyPatients();
  });

  private filteredListSource = computed(() => {
    const term = this.searchTerm().toLowerCase();
    if (!term) {
      return this.listSource();
    }
    return this.listSource().filter(p => 
      (p.lastName.toLowerCase() + ' ' + p.firstName.toLowerCase()).includes(term) ||
      p.name.toLowerCase().includes(term)
    );
  });

  enrolledDisplayList = computed(() => {
    return this.filteredListSource()
      .filter(p => p.isEnrolled)
      .sort((a, b) => a.name.localeCompare(b.name));
  });

  constructor() {
    effect(() => {
      const fp = this.focusPatient();
      const initial = this.initialPatients.filter(p => !fp || p.id !== fp.id);
      const allPatients = fp ? [...initial, fp] : [...initial];
      
      const patientsCopy = allPatients.map(p => ({...p, alerts: [...p.alerts]}));
      
      this.workingCopyPatients.set(patientsCopy);

      // Record initial enrolled IDs and initial scope once during initialization
      untracked(() => {
        this.initialEnrolledIds.set(new Set(patientsCopy.filter(p => p.isEnrolled).map(p => p.id)));
        this.initialScope.set({
          enrollmentType: this.enrollmentType(),
          seriesEndType: this.seriesEndType(),
          seriesSessionCount: this.seriesSessionCount(),
          seriesEndDate: this.seriesEndDate()
        });
      });
    });
  }

  onSearch(event: Event) { this.searchTerm.set((event.target as HTMLInputElement).value); }
  onSeriesCountInput(event: Event) { this.seriesSessionCount.set(+(event.target as HTMLInputElement).value); }
  onSeriesDateInput(event: Event) { this.seriesEndDate.set((event.target as HTMLInputElement).value); }

  toggleEnrollment(patientId: number) {
    this.workingCopyPatients.update(patients => 
      patients.map(p => p.id === patientId ? { ...p, isEnrolled: !p.isEnrolled } : p)
    );
  }

  onConfirm() {
    if (!this.hasChanges()) return;

    const fp = this.focusPatient();
    const initial = this.initialPatients.filter(p => !fp || p.id !== fp.id);
    const initialPlusFocus = fp ? [...initial, fp] : initial;

    const initialStateMap = new Map(initialPlusFocus.map(p => [p.id, p.isEnrolled]));
    const finalState = this.workingCopyPatients();
    
    const enrolled: number[] = [];
    const unenrolled: number[] = [];

    finalState.forEach(p => {
        const initial = initialStateMap.get(p.id);
        if (p.isEnrolled && !initial) enrolled.push(p.id);
        else if (!p.isEnrolled && initial) unenrolled.push(p.id);
    });
    
    let scope: EnrollmentScope;
    if (!this.activity().isRecurring || this.enrollmentType() === 'single') {
        scope = { type: 'this_event_only' };
    } else {
        const endType = this.seriesEndType();
        if (endType === 'indefinite') {
            scope = { type: 'this_and_future', endCondition: { type: 'indefinite' } };
        } else if (endType === 'date') {
            scope = { type: 'this_and_future', endCondition: { type: 'by_date', date: this.seriesEndDate() } };
        } else { // count
            scope = { type: 'this_and_future', endCondition: { type: 'by_count', count: this.seriesSessionCount() } };
        }
    }

    this.confirm.emit({ enrolled, unenrolled, scope });
  }

  onCancel() {
    this.close.emit();
  }
}
