
import { Component, ChangeDetectionStrategy, signal } from '@angular/core';
import { EnrollmentModalComponent, Activity, EnrollmentScope, Patient } from './components/enrollment-modal/enrollment-modal.component';
import { AgendaComponent, ViewMode } from './components/agenda/agenda.component';
import { EnrollmentSidePanelComponent, ActivityType, Occurrence, CardRecurrenceConfig } from './components/enrollment-side-panel/enrollment-side-panel.component';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [EnrollmentModalComponent, AgendaComponent, EnrollmentSidePanelComponent],
  template: `
<app-agenda 
  [viewMode]="viewMode()"
  (openEnrollment)="handleOpenEnrollment($event)"
  (viewModeChanged)="handleViewModeChange($event)"
  (addActivityRequest)="handleOpenSidePanel()">
</app-agenda>

@if (isModalVisible() && selectedActivity()) {
  <app-enrollment-modal 
    [activity]="selectedActivity()!"
    [focusPatient]="viewMode() === 'patient' ? mockFocusPatient : null"
    (close)="handleCloseModal()"
    (confirm)="handleConfirmModal($event)">
  </app-enrollment-modal>
}

@if (isSidePanelVisible()) {
  <app-enrollment-side-panel
    [patient]="mockFocusPatient"
    (close)="handleCloseSidePanel()"
    (createNewRdv)="handleCreateNewRdv($event)">
  </app-enrollment-side-panel>
}
  `,
  styles: []
})
export class AppComponent {
  isModalVisible = signal(false);
  isSidePanelVisible = signal(false);
  selectedActivity = signal<Activity | null>(null);
  viewMode = signal<ViewMode>('activities');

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

  // --- Modal Methods ---
  handleOpenEnrollment(activity: Activity) {
    this.selectedActivity.set(activity);
    this.isModalVisible.set(true);
  }

  handleCloseModal() {
    this.isModalVisible.set(false);
    this.selectedActivity.set(null);
    console.log('Modal closed');
  }

  handleConfirmModal(enrollment: { enrolled: number[], unenrolled: number[], scope: EnrollmentScope }) {
    this.isModalVisible.set(false);
    this.selectedActivity.set(null);
    console.log('Enrollment confirmed via Modal:', enrollment);
  }

  // --- Side Panel Methods ---
  handleOpenSidePanel() {
    this.isSidePanelVisible.set(true);
  }

  handleCloseSidePanel() {
    this.isSidePanelVisible.set(false);
    console.log('Side panel closed');
  }

  handleCreateNewRdv(activityType: ActivityType) {
    this.isSidePanelVisible.set(false);
    
    const startDate = new Date();
    startDate.setHours(startDate.getHours() + 1, 0, 0, 0);
    const endDate = new Date(startDate);
    endDate.setHours(startDate.getHours() + 1);

    const newActivity: Activity = {
      name: activityType.name,
      date: startDate.toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
      time: `${startDate.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })} - ${endDate.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`,
      start: startDate,
      capacity: activityType.capacity,
      isRecurring: false
    };
    
    this.handleOpenEnrollment(newActivity);
  }

  // --- Global Methods ---
  handleViewModeChange(mode: ViewMode) {
    this.viewMode.set(mode);
  }
}
