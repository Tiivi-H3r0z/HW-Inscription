
import { Component, ChangeDetectionStrategy, signal, computed, output, effect, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DateRangePickerComponent, DateRange } from '../date-range-picker/date-range-picker.component';

export interface Patient {
  id: number;
  name: string;
  room: string;
  sector: string;
  alerts: { icon: string; color: string; tooltip: string }[]; // Using text-based icons
  isEnrolled: boolean;
}

export interface Activity {
  name: string;
  date: string;
  time: string;
  capacity: number;
}

@Component({
  selector: 'app-enrollment-modal',
  standalone: true,
  imports: [CommonModule, DateRangePickerComponent],
  templateUrl: './enrollment-modal.component.html',
  styleUrls: ['./enrollment-modal.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EnrollmentModalComponent {
  activity = input.required<Activity>();
  close = output<void>();
  confirm = output<{ enrolled: number[], unenrolled: number[] }>();

  // --- MOCK DATA ---
  focusPatient = signal<Patient>({
    id: 101,
    name: 'MARCHAND, LUCIE',
    room: 'CH 102',
    sector: 'Secteur A',
    alerts: [{ icon: 'Chute', color: '#D32F2F', tooltip: 'Risque de chute élevé' }],
    isEnrolled: false,
  });

  private initialPatients: Patient[] = [
      { id: 1, name: 'BLOT, MARCELLE', room: 'CH 201', sector: 'Secteur A', alerts: [], isEnrolled: true },
      { id: 2, name: 'BONNEL, FRANCINE', room: 'CH 202', sector: 'Secteur B', alerts: [{ icon: 'Cardio', color: 'orange', tooltip: 'Surveillance cardiaque'}], isEnrolled: true },
      { id: 3, name: 'BOUDIAR, CHRISTIAN', room: 'CH 203', sector: 'Secteur A', alerts: [], isEnrolled: true },
      { id: 4, name: 'BLANCHARD, JOSETTE', room: 'CH 301', sector: 'Secteur C', alerts: [{ icon: 'Chute', color: '#D32F2F', tooltip: 'Risque de chute élevé'}], isEnrolled: false },
      { id: 5, name: 'BONNEL, REGINE', room: 'CH 302', sector: 'Secteur B', alerts: [], isEnrolled: true },
      { id: 6, name: 'BRETEZ, HELENE', room: 'CH 303', sector: 'Secteur A', alerts: [], isEnrolled: false },
      { id: 7, name: 'BOUCHIKHCHAME, HELENE', room: 'CH 401', sector: 'Secteur C', alerts: [], isEnrolled: true },
      { id: 8, name: 'BAETZ, NICOLE', room: 'CH 402', sector: 'Secteur B', alerts: [{ icon: 'Allergie', color: 'goldenrod', tooltip: 'Allergies connues'}], isEnrolled: false },
      { id: 9, name: 'DUPONT, JEAN', room: 'CH 403', sector: 'Secteur A', alerts: [], isEnrolled: false },
      { id: 10, name: 'MARTIN, ALINE', room: 'CH 501', sector: 'Secteur C', alerts: [], isEnrolled: false },
  ];

  private workingCopyPatients = signal<Patient[]>([...this.initialPatients, this.focusPatient()]);
  
  // --- STATE MANAGEMENT ---
  searchTerm = signal('');

  enrolledCount = computed(() => this.workingCopyPatients().filter(p => p.isEnrolled).length);

  displayList = computed(() => {
    const term = this.searchTerm().toLowerCase();
    
    let listSource = this.workingCopyPatients();

    // If the focus patient is not enrolled, they are only in the "proposed" section,
    // not in the main list.
    if (!this.focusPatient().isEnrolled) {
      listSource = listSource.filter(p => p.id !== this.focusPatient().id);
    }
    
    const filteredBySearch = term
      ? listSource.filter(p => p.name.toLowerCase().includes(term))
      : listSource;
    
    return filteredBySearch.sort((a, b) => {
      // Enrolled patients come first
      if (a.isEnrolled && !b.isEnrolled) return -1;
      if (!a.isEnrolled && b.isEnrolled) return 1;
      // Then sort by name
      return a.name.localeCompare(b.name);
    });
  });

  // --- ACTIONS ---
  onDatesChanged(dates: DateRange) {
    console.log('Selected date range:', dates);
    // Here, you could implement logic to check for patient conflicts 
    // within the selected date range and update their 'alerts' accordingly.
  }

  onSearch(event: Event) {
    this.searchTerm.set((event.target as HTMLInputElement).value);
  }

  toggleEnrollment(patientId: number) {
    this.workingCopyPatients.update(patients => 
      patients.map(p => 
        p.id === patientId ? { ...p, isEnrolled: !p.isEnrolled } : p
      )
    );
    // Also update the focus patient signal if it was the one toggled
    if (this.focusPatient().id === patientId) {
        this.focusPatient.update(p => ({...p, isEnrolled: !p.isEnrolled}));
    }
  }

  onConfirm() {
    const initialStateMap = new Map(this.initialPatients.map(p => [p.id, p.isEnrolled]));
    const finalState = this.workingCopyPatients();
    
    const enrolled: number[] = [];
    const unenrolled: number[] = [];

    finalState.forEach(p => {
        const initial = initialStateMap.get(p.id);
        if (p.isEnrolled && !initial) {
            enrolled.push(p.id);
        } else if (!p.isEnrolled && initial) {
            unenrolled.push(p.id);
        }
    });

    this.confirm.emit({ enrolled, unenrolled });
  }

  onCancel() {
    this.close.emit();
  }
}
