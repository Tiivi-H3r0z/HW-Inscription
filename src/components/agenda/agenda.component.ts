
import { Component, ChangeDetectionStrategy, signal, computed, output, input } from '@angular/core';
import { CommonModule, NgOptimizedImage } from '@angular/common';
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
  imports: [CommonModule, NgOptimizedImage],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
<div class="agenda-container">
  <!-- HEADER -->
  <header class="agenda-header">
    <div class="header-left">
      <!-- Use NgOptimizedImage for performance as per guidelines -->
      <img ngSrc="https://www.evolucare.com/wp-content/uploads/2023/10/logo-evolucare-baseline-quadri.svg" alt="Evolucare Logo" class="logo" width="150" height="24" priority>
      <div class="mode-toggle">
        <button 
          class="mode-btn" 
          [class.active]="viewMode() === 'patient'"
          (click)="viewModeChanged.emit('patient')">
          Inscription Patient
        </button>
        <button 
          class="mode-btn" 
          [class.active]="viewMode() === 'activities'"
          (click)="viewModeChanged.emit('activities')">
          Agenda Activités
        </button>
      </div>
      <div class="patient-context">
        <span class="agenda-title">{{ agendaTitle() }}</span>
      </div>
    </div>
    <div class="header-right">
       <div class="view-selector">
        <button class="view-btn">Journée</button>
        <button class="view-btn active">Semaine</button>
        <button class="view-btn">Mois</button>
        <button class="view-btn">Agenda</button>
        <button class="view-btn">Planning de la semaine</button>
      </div>
    </div>
  </header>

  <!-- DATE NAVIGATION -->
  <div class="date-nav">
     <div class="nav-controls">
        <button class="nav-btn" (click)="previousWeek()" title="Semaine précédente">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor"><path fill-rule="evenodd" d="M9.78 4.22a.75.75 0 0 1 0 1.06L7.06 8l2.72 2.72a.75.75 0 1 1-1.06 1.06L5.47 8.53a.75.75 0 0 1 0-1.06l3.25-3.25a.75.75 0 0 1 1.06 0Z" clip-rule="evenodd" /></svg>
        </button>
        <button class="nav-btn" (click)="nextWeek()" title="Semaine suivante">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor"><path fill-rule="evenodd" d="M6.22 4.22a.75.75 0 0 0 0 1.06L8.94 8l-2.72 2.72a.75.75 0 1 0 1.06 1.06L10.53 8.53a.75.75 0 0 0 0-1.06L7.28 4.22a.75.75 0 0 0-1.06 0Z" clip-rule="evenodd" /></svg>
        </button>
        <span class="date-range">{{ dateRangeDisplay() }}</span>
     </div>
     @if (viewMode() === 'patient') {
        <button class="btn btn-primary btn-add-activity" (click)="addActivityRequest.emit()">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor"><path d="M8.75 3.75a.75.75 0 0 0-1.5 0v3.5h-3.5a.75.75 0 0 0 0 1.5h3.5v3.5a.75.75 0 0 0 1.5 0v-3.5h3.5a.75.75 0 0 0 0-1.5h-3.5v-3.5Z" /></svg>
          <span>Ajouter une activité</span>
        </button>
      }
  </div>

  <!-- CALENDAR GRID -->
  <div class="calendar-grid">
    <!-- Empty corner -->
    <div class="corner"></div>
    
    <!-- Day Headers -->
    @for (day of weekDays(); track day) {
      <div class="day-header" [class.is-today]="isToday(day)">
        <span class="day-name">{{ day | date:'EEEE':'':'fr-FR' }}</span>
        <span class="day-number">{{ day | date:'d' }}</span>
      </div>
    }

    <!-- Time Labels -->
    <div class="time-labels">
      @for(time of TIME_LABELS; track time) {
        <div class="time-label">{{ time }}</div>
      }
    </div>

    <!-- Grid Body -->
    <div class="grid-body">
      <!-- Background grid lines -->
      @for (day of weekDays(); track day; let dayIndex = $index) {
        <div class="day-column" [style.grid-column]="dayIndex + 1">
           @for(hour of HOURS; track hour) {
              <div class="time-slot" (click)="onSlotClick(day, hour)"></div>
           }
        </div>
      }

      <!-- Events -->
      @for (event of eventsForWeek(); track event.id) {
        <div class="event-item" [style]="getEventStyle(event)" (click)="onEventClick(event)">
            <div class="event-title-line">
              <p class="event-title">{{ event.title }} ({{ event.participants.length }})</p>
              @if(event.recurrence) {
                <svg class="recurrence-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" [attr.title]="event.recurrenceEndDate ? 'Récurrence avec date de fin' : 'Récurrence sans date de fin'">
                  <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/>
                  <path d="M21 3v5h-5"/>
                  <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/>
                  <path d="M3 21v-5h5"/>
                </svg>
              }
            </div>
            @for(p of event.participants; track p) {
              <p class="event-participant">- {{ p }}</p>
            }
            <p class="event-recurrence-type">
                @if (event.recurrence && event.recurrenceEndDate) {
                    Récurrence + fin
                } @else if (event.recurrence) {
                    Récurrence
                } @else {
                    Sans récurrence
                }
            </p>
        </div>
      }
    </div>
  </div>
</div>
  `,
  styles: [`
:host {
  display: flex;
  flex-direction: column;
  height: 100vh;
  width: 100%;
  background-color: var(--card-bg);
  color: var(--text-primary);
}

.agenda-container {
  display: flex;
  flex-direction: column;
  height: 100%;
}

/* Header */
.agenda-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background-color: var(--indigo-deep);
  color: white;
  padding: 0.5rem 1.5rem;
  flex-shrink: 0;
}
.header-left {
  display: flex;
  align-items: center;
  gap: 1.5rem;
}
.header-right {
  display: flex;
  align-items: center;
  gap: 1rem;
}
.logo {
  height: 24px;
  width: auto;
}
.patient-context {
  display: flex;
  align-items: center;
  border-left: 1px solid rgba(255, 255, 255, 0.3);
  padding-left: 1.5rem;
}
.agenda-title {
  font-size: 14px;
  font-weight: 600;
}

.mode-toggle {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.mode-btn {
  background: none;
  border: 1px solid rgba(255, 255, 255, 0.5);
  color: rgba(255, 255, 255, 0.8);
  padding: 0.25rem 0.75rem;
  font-size: 12px;
  font-weight: 500;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
}
.mode-btn:hover {
  background-color: rgba(255, 255, 255, 0.1);
  color: white;
}
.mode-btn.active {
  background-color: var(--card-bg);
  color: var(--indigo-deep);
  border-color: var(--card-bg);
}

.view-selector {
  display: flex;
  background-color: rgba(255,255,255,0.1);
  border-radius: 6px;
  padding: 2px;
}
.view-btn {
  background: none;
  border: none;
  color: white;
  padding: 0.25rem 0.75rem;
  font-size: 12px;
  font-weight: 500;
  border-radius: 4px;
  cursor: pointer;
  transition: background-color 0.2s;
}
.view-btn.active, .view-btn:hover {
  background-color: var(--card-bg);
  color: var(--indigo-deep);
}


/* Date Navigation */
.date-nav {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.75rem 1.5rem;
  border-bottom: 1px solid var(--border-color);
  flex-shrink: 0;
}
.nav-controls {
    display: flex;
    align-items: center;
    gap: 0.5rem;
}
.nav-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border: 1px solid var(--border-color);
  background-color: var(--card-bg);
  border-radius: 6px;
  cursor: pointer;
  color: var(--text-secondary);
}
.nav-btn:hover {
    background-color: var(--app-bg);
}
.nav-btn svg {
  width: 20px;
  height: 20px;
}
.date-range {
  font-size: 1.25rem;
  font-weight: 600;
  color: var(--text-primary);
  margin-left: 0.5rem;
}


/* Calendar Grid */
.calendar-grid {
  flex-grow: 1;
  display: grid;
  grid-template-columns: 60px repeat(7, 1fr);
  grid-template-rows: auto 1fr;
  overflow-y: auto;
}

.corner {
  grid-column: 1;
  grid-row: 1;
  border-bottom: 1px solid var(--border-color);
  border-right: 1px solid var(--border-color);
}

.day-header {
  grid-row: 1;
  text-align: center;
  padding: 0.75rem 0.5rem;
  border-bottom: 1px solid var(--border-color);
  border-right: 1px solid var(--border-color);
  font-size: 12px;
  text-transform: capitalize;
}
.day-header:last-child {
  border-right: none;
}
.day-name {
  font-weight: 600;
  color: var(--text-secondary);
  margin-right: 0.5rem;
}
.day-number {
  font-weight: 600;
  color: var(--text-primary);
  padding: 2px 6px;
  border-radius: 99px;
}
.day-header.is-today .day-number {
    background-color: var(--indigo-deep);
    color: white;
}

.time-labels {
  grid-column: 1;
  grid-row: 2;
  display: flex;
  flex-direction: column;
  border-right: 1px solid var(--border-color);
}
.time-label {
  flex-grow: 1;
  text-align: center;
  font-size: 11px;
  color: var(--text-secondary);
  position: relative;
  top: -7px;
}

.grid-body {
  grid-column: 2 / -1;
  grid-row: 2;
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  grid-template-rows: repeat(28, 30px); /* 30 min slots, 30px height */
  position: relative;
}

.day-column {
  grid-row: 1 / -1;
  display: grid;
  grid-template-rows: subgrid;
  border-right: 1px solid var(--border-color);
}
.day-column:last-child {
  border-right: none;
}

.time-slot {
  border-bottom: 1px solid var(--border-color);
  transition: background-color 0.2s;
  cursor: pointer;
}
.time-slot:nth-child(odd) {
    border-bottom-style: dashed;
}
.time-slot:hover {
    background-color: var(--indigo-soft);
}

/* Events */
.event-item {
  position: relative;
  margin: 0 4px;
  border-radius: 4px;
  padding: 4px 8px;
  color: white;
  font-size: 11px;
  overflow: hidden;
  cursor: pointer;
  border-left: 3px solid rgba(0,0,0,0.3);
  transition: filter 0.2s;
}
.event-item:hover {
  filter: brightness(1.1);
}

.event-title-line {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 4px;
}

.event-title {
  font-weight: 600;
  margin: 0 0 2px 0;
  padding: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.recurrence-icon {
  width: 12px;
  height: 12px;
  flex-shrink: 0;
  opacity: 0.8;
}

.event-participant {
  margin: 0;
  padding: 0;
  opacity: 0.9;
}

.event-recurrence-type {
  margin: 4px 0 0;
  padding: 0;
  font-size: 9px;
  font-style: italic;
  opacity: 0.7;
  white-space: nowrap;
}

/* Button Styles */
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 32px;
  padding: 0 0.875rem;
  font-size: 12px;
  font-weight: 600;
  border-radius: 6px;
  border: 1px solid transparent;
  cursor: pointer;
  transition: all 0.2s;
  white-space: nowrap;
}

.btn-primary { 
  background-color: var(--indigo-deep); 
  color: white; 
  border-color: var(--indigo-deep); 
}

.btn-primary:hover {
  filter: brightness(1.1);
}

.btn-primary svg {
  width: 14px;
  height: 14px;
}

.btn-add-activity {
  gap: 0.5rem;
}
  `]
})
export class AgendaComponent {
  viewMode = input.required<ViewMode>();
  openEnrollment = output<Activity>();
  viewModeChanged = output<ViewMode>();
  addActivityRequest = output<void>();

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
