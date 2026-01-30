
import { Component, ChangeDetectionStrategy, signal } from '@angular/core';
import { EnrollmentModalComponent, Activity, EnrollmentScope, Patient } from './components/enrollment-modal/enrollment-modal.component';
import { AgendaComponent, ViewMode } from './components/agenda/agenda.component';

@Component({
  selector: 'app-root',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [EnrollmentModalComponent, AgendaComponent],
  template: `
<app-agenda 
  [viewMode]="viewMode()"
  (openEnrollment)="handleOpenEnrollment($event)"
  (viewModeChanged)="handleViewModeChange($event)">
</app-agenda>

@if (isModalVisible() && selectedActivity()) {
  <app-enrollment-modal 
    [activity]="selectedActivity()!"
    [focusPatient]="viewMode() === 'patient' ? mockFocusPatient : null"
    (close)="handleClose()"
    (confirm)="handleConfirm($event)">
  </app-enrollment-modal>
}
  `,
  styles: []
})
export class AppComponent {
  isModalVisible = signal(false);
  selectedActivity = signal<Activity | null>(null);
  viewMode = signal<ViewMode>('activities');

  // The focus patient is now managed at the app level, and only passed to the modal in the correct context.
  mockFocusPatient: Patient = {
    id: 101,
    lastName: 'MARCHAND',
    firstName: 'LUCIE',
    name: 'MARCHAND, LUCIE',
    gender: 'F',
    birthDate: '08/06/1985',
    room: 'CH 102',
    sector: 'Secteur A',
    service: 'CHIRURGIE',
    responsibleDoctor: 'AIEM ALAIN',
    alerts: [{ icon: 'Chute', color: '#D32F2F', tooltip: 'Risque de chute élevé' }],
    isEnrolled: false,
  };

  handleOpenEnrollment(activity: Activity) {
    this.selectedActivity.set(activity);
    this.isModalVisible.set(true);
  }

  handleClose() {
    this.isModalVisible.set(false);
    this.selectedActivity.set(null);
    console.log('Modal closed');
  }

  handleConfirm(enrollment: { enrolled: number[], unenrolled: number[], scope: EnrollmentScope }) {
    this.isModalVisible.set(false);
    this.selectedActivity.set(null);
    console.log('Enrollment confirmed:', enrollment);
  }

  handleViewModeChange(mode: ViewMode) {
    this.viewMode.set(mode);
  }
}
