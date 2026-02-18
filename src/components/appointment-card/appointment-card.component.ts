
import { Component, ChangeDetectionStrategy, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Occurrence, CardRecurrenceConfig, AvailabilityStatus } from '../enrollment-side-panel/enrollment-side-panel.component';

@Component({
  selector: 'app-appointment-card',
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './appointment-card.component.html',
  styleUrl: './appointment-card.component.css'
})
export class AppointmentCardComponent {
  occurrence = input.required<Occurrence>();
  status = input<AvailabilityStatus>('idle');
  config = input.required<CardRecurrenceConfig>();
  confirmationMessage = input<string>('');
  isLoading = input<boolean>(false);
  isFocused = input<boolean>(false);
  activityName = input.required<string>();

  checkAvailabilityRequest = output<Occurrence>();
  enrollRequest = output<{ occurrence: Occurrence, config: CardRecurrenceConfig }>();
  cancelRequest = output<Occurrence>();
  configChange = output<{ occId: string, newConfig: Partial<CardRecurrenceConfig> }>();

  onRequestCheckAvailability() {
    if (this.status() === 'idle') {
      this.checkAvailabilityRequest.emit(this.occurrence());
    }
  }

  onEnrollClick() {
    this.enrollRequest.emit({ occurrence: this.occurrence(), config: this.config() });
  }

  onCancelClick() {
    this.cancelRequest.emit(this.occurrence());
  }

  updateConfig(partial: Partial<CardRecurrenceConfig>) {
    this.configChange.emit({ occId: this.occurrence().id, newConfig: partial });
  }

  toggleNoEndDate(event: Event) {
    const checked = (event.target as HTMLInputElement).checked;
    this.updateConfig({ endCondition: checked ? 'no_end_date' : 'by_count' });
  }

  adjustCount(delta: number) {
    const current = this.config();
    const newCount = Math.max(1, current.count + delta);
    
    const newDate = new Date(this.occurrence().start);
    newDate.setDate(newDate.getDate() + (newCount - 1) * 7);
    
    this.updateConfig({ 
      count: newCount, 
      endDate: newDate.toISOString().split('T')[0] 
    });
  }

  onDateChange(event: Event) {
    const val = (event.target as HTMLInputElement).value;
    if (!val) return;
    
    const start = this.occurrence().start;
    const end = new Date(val);
    const diff = end.getTime() - start.getTime();
    const days = diff / (1000 * 60 * 60 * 24);
    const count = Math.max(1, Math.floor(days / 7) + 1);
    
    this.updateConfig({ endDate: val, count });
  }
}
