
import { Component, ChangeDetectionStrategy, signal, computed, output, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Activity } from '../enrollment-modal/enrollment-modal.component';

export type ViewMode = 'patient' | 'activities';

interface AgendaEvent {
  id: number;
  title: string;
  subtitle: string;
  participants: string[];
  start: Date;
  end: Date;
  color: string;
  recurrence?: 'weekly';
  recurrenceEndDate?: Date;
}

type DisplayableAgendaEvent = AgendaEvent & { dayIndex: number };

@Component({
  selector: 'app-agenda',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './agenda.component.html',
  styleUrls: ['./agenda.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AgendaComponent {
  viewMode = input.required<ViewMode>();
  openEnrollment = output<Activity>();
  viewModeChanged = output<ViewMode>();

  private mockEvents: AgendaEvent[] = [
    { 
      id: 1,
      title: 'Art-thérapie',
      subtitle: 'MARCHE',
      participants: ['Patrice VIEUX'],
      start: new Date('2026-01-20T07:00:00'),
      end: new Date('2026-01-20T08:00:00'),
      color: '#b91c1c',
    },
    { 
      id: 2,
      title: 'Art-thérapie',
      subtitle: 'VIEUX',
      participants: ['Patrice VIEUX'],
      start: new Date('2026-01-22T14:00:00'),
      end: new Date('2026-01-22T15:30:00'),
      color: '#6d28d9',
      recurrence: 'weekly',
      recurrenceEndDate: new Date('2026-02-15T00:00:00')
    },
    {
      id: 3,
      title: 'Médiation corporelle',
      subtitle: 'MARCHE',
      participants: ['Patrice VIEUX', 'Monthly group therapy'],
      start: new Date('2026-01-25T10:00:00'),
      end: new Date('2026-01-25T11:30:00'),
      color: '#166534',
      recurrence: 'weekly'
    }
  ];
  
  TIME_LABELS = Array.from({ length: 15 }, (_, i) => `${(i + 6).toString().padStart(2, '0')}:00`);
  HOURS = Array.from({ length: 14 * 2 }, (_, i) => i);

  currentDate = signal(new Date('2026-01-21T12:00:00'));
  
  mockPatientName = 'BOUCHER FRANCOIS';
  agendaTitle = computed(() => {
    if (this.viewMode() === 'patient') {
      return `Inscription ${this.mockPatientName} sur activité`;
    }
    return 'Agenda activités';
  });
  
  weekDays = computed(() => {
    const startOfWeek = this.getStartOfWeek(this.currentDate());
    return Array.from({ length: 7 }, (_, i) => {
      const date = new Date(startOfWeek);
      date.setDate(date.getDate() + i);
      return date;
    });
  });

  dateRangeDisplay = computed(() => {
      const start = this.weekDays()[0];
      const end = this.weekDays()[6];
      const monthFormat = new Intl.DateTimeFormat('fr-FR', { month: 'long' });
      const yearFormat = new Intl.DateTimeFormat('fr-FR', { year: 'numeric' });

      if (start.getMonth() === end.getMonth()) {
          return `${start.getDate()} - ${end.getDate()} ${monthFormat.format(start)} ${yearFormat.format(start)}`;
      }
      return `${start.getDate()} ${monthFormat.format(start)} - ${end.getDate()} ${monthFormat.format(end)} ${yearFormat.format(start)}`;
  });
  
  eventsForWeek = computed((): DisplayableAgendaEvent[] => {
    const weekStart = this.weekDays()[0];
    const weekEnd = new Date(this.weekDays()[6]);
    weekEnd.setHours(23, 59, 59, 999);

    const events: DisplayableAgendaEvent[] = [];
    
    this.mockEvents.forEach(event => {
      if (event.recurrence === 'weekly') {
        let eventDate = new Date(event.start);
        while (eventDate <= weekEnd) {
          if (eventDate >= weekStart && (!event.recurrenceEndDate || eventDate <= event.recurrenceEndDate)) {
             events.push({
              ...event,
              start: new Date(eventDate),
              end: new Date(new Date(eventDate).setHours(event.end.getHours(), event.end.getMinutes())),
              dayIndex: eventDate.getDay() === 0 ? 6 : eventDate.getDay() - 1
            });
          }
          eventDate.setDate(eventDate.getDate() + 7);
        }
      } else {
        if (event.start >= weekStart && event.start <= weekEnd) {
          events.push({
            ...event,
            dayIndex: event.start.getDay() === 0 ? 6 : event.start.getDay() - 1
          });
        }
      }
    });
    return events;
  });

  isToday(date: Date) {
    const today = new Date();
    return date.getDate() === today.getDate() &&
           date.getMonth() === today.getMonth() &&
           date.getFullYear() === today.getFullYear();
  }

  getEventStyle(event: DisplayableAgendaEvent) {
    const startHour = event.start.getHours() + event.start.getMinutes() / 60;
    const endHour = event.end.getHours() + event.end.getMinutes() / 60;
    const startRow = (startHour - 6) * 2 + 1;
    const endRow = (endHour - 6) * 2 + 1;

    return {
      'grid-column': event.dayIndex + 1,
      'grid-row': `${Math.max(1, Math.floor(startRow))} / ${Math.floor(endRow)}`,
      'background-color': event.color,
    };
  }
  
  previousWeek() {
    this.currentDate.update(d => {
      const newDate = new Date(d);
      newDate.setDate(d.getDate() - 7);
      return newDate;
    });
  }

  nextWeek() {
    this.currentDate.update(d => {
      const newDate = new Date(d);
      newDate.setDate(d.getDate() + 7);
      return newDate;
    });
  }
  
  goToToday() {
      this.currentDate.set(new Date());
  }

  onEventClick(event: DisplayableAgendaEvent) {
      this.openEnrollment.emit({
          name: `${event.title} - ${event.subtitle}`,
          date: event.start.toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
          time: `${event.start.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })} - ${event.end.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`,
          start: event.start,
          capacity: 12,
          isRecurring: !!event.recurrence,
          recurrenceEndDate: event.recurrenceEndDate
      });
  }

  onSlotClick(day: Date, hourSlot: number) {
    const hour = 6 + Math.floor(hourSlot / 2);
    const minute = (hourSlot % 2) * 30;
    
    const startDate = new Date(day);
    startDate.setHours(hour, minute, 0, 0);

    const endDate = new Date(startDate);
    endDate.setHours(startDate.getHours() + 1);

    this.openEnrollment.emit({
        name: `Art-thérapie`,
        date: startDate.toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
        time: `${startDate.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })} - ${endDate.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`,
        start: startDate,
        capacity: 12,
        isRecurring: false,
        recurrenceEndDate: undefined
    });
  }

  private getStartOfWeek(date: Date): Date {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(d.setDate(diff));
  }
}
