
import { Component, ChangeDetectionStrategy, signal } from '@angular/core';
import { EnrollmentModalComponent, Activity } from './components/enrollment-modal/enrollment-modal.component';
import { AgendaComponent } from './components/agenda/agenda.component';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [EnrollmentModalComponent, AgendaComponent]
})
export class AppComponent {
  isModalVisible = signal(false);
  selectedActivity = signal<Activity | null>(null);

  handleOpenEnrollment(activity: Activity) {
    this.selectedActivity.set(activity);
    this.isModalVisible.set(true);
  }

  handleClose() {
    this.isModalVisible.set(false);
    this.selectedActivity.set(null);
    console.log('Modal closed');
  }

  handleConfirm(enrollment: { enrolled: number[], unenrolled: number[] }) {
    this.isModalVisible.set(false);
    this.selectedActivity.set(null);
    console.log('Enrollment confirmed:', enrollment);
  }
}
