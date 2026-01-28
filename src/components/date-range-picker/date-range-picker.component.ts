
import { Component, ChangeDetectionStrategy, signal, output, effect, WritableSignal } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface DateRange {
  startDate: string;
  endDate: string | null;
}

@Component({
  selector: 'app-date-range-picker',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './date-range-picker.component.html',
  styleUrls: ['./date-range-picker.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DateRangePickerComponent {
  datesChanged = output<DateRange>();

  startDate = signal('29/01/2026');
  endDate = signal('');
  noEndDate = signal(false);
  
  constructor() {
    effect(() => {
      this.datesChanged.emit({
        startDate: this.startDate(),
        endDate: this.noEndDate() ? null : this.endDate(),
      });
    });
  }

  updateInput(signal: WritableSignal<string>, event: Event) {
    signal.set((event.target as HTMLInputElement).value);
  }

  clearStartDate() {
      this.startDate.set('');
  }

  toggleNoEndDate() {
    this.noEndDate.update(value => !value);
    if (this.noEndDate()) {
      this.endDate.set('');
    }
  }
}
