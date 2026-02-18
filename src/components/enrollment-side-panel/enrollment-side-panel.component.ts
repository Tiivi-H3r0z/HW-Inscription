
import { Component, ChangeDetectionStrategy, signal, computed, output, input, effect, untracked } from '@angular/core';
import { CommonModule, formatDate } from '@angular/common';
import { Patient } from '../enrollment-modal/enrollment-modal.component';
import { 
  ACTIVITY_HIERARCHY,
  generateMockScheduleForList, 
  ActivityType, 
  Occurrence,
  HierarchyNode,
  getActivitiesFromNode
} from '../../data/mock-agenda.data';
import { AppointmentCardComponent } from '../appointment-card/appointment-card.component';

export { ActivityType, Occurrence, CardRecurrenceConfig, AvailabilityStatus };

type AvailabilityStatus = 'idle' | 'loading' | 'available' | 'full' | 'enrolled';

interface CardRecurrenceConfig {
  type: 'single' | 'series';
  endCondition: 'by_count' | 'no_end_date';
  count: number;
  endDate: string;
}

interface DayGroup {
  dayKey: string;
  date: Date;
  dayNumber: string;
  dayName: string;
  occurrences: Occurrence[];
}

interface MonthGroup {
  monthLabel: string;
  days: DayGroup[];
}

interface SelectionContext {
  activities: ActivityType[];
  selectedName: string;
}

@Component({
  selector: 'app-enrollment-side-panel',
  imports: [CommonModule, AppointmentCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './enrollment-side-panel.component.html',
  styleUrl: './enrollment-side-panel.component.css'
})
export class EnrollmentSidePanelComponent {
  patient = input.required<Patient>();
  close = output<void>();
  createNewRdv = output<ActivityType>();

  view = signal<'activity' | 'occurrence'>('activity');
  searchTerm = signal('');
  
  hierarchy = ACTIVITY_HIERARCHY;
  expandedNodes = signal<Set<string>>(new Set());
  currentSelection = signal<SelectionContext | null>(null);
  currentOccurrences = signal<Occurrence[]>([]); 

  availabilityStatus = signal<Record<string, AvailabilityStatus>>({});
  cardConfigs = signal<Record<string, CardRecurrenceConfig>>({});
  enrollmentConfirmation = signal<Record<string, string>>({});
  
  // Track focused card for the micro-interaction
  focusedCardId = signal<string | null>(null);
  loadingCardId = signal<string | null>(null);

  isPanelBusy = computed(() => this.loadingCardId() !== null);

  groupedOccurrences = computed(() => {
    const list = this.currentOccurrences();
    if (!list.length) return [];
    const groups: MonthGroup[] = [];
    let lastMonth = '', lastDay = '';
    let currMonth: MonthGroup | null = null, currDay: DayGroup | null = null;

    for (const occ of list) {
      const monthKey = formatDate(occ.start, 'MMMM yyyy', 'fr-FR');
      if (monthKey !== lastMonth) {
        currMonth = { monthLabel: monthKey.charAt(0).toUpperCase() + monthKey.slice(1), days: [] };
        groups.push(currMonth);
        lastMonth = monthKey;
      }
      const dayKey = formatDate(occ.start, 'yyyy-MM-dd', 'fr-FR');
      if (dayKey !== lastDay) {
        currDay = {
          dayKey, date: occ.start,
          dayNumber: formatDate(occ.start, 'd', 'fr-FR'),
          dayName: formatDate(occ.start, 'EEEE', 'fr-FR'),
          occurrences: []
        };
        currMonth?.days.push(currDay);
        lastDay = dayKey;
      }
      currDay?.occurrences.push(occ);
    }
    return groups;
  });

  constructor() {
    effect(() => {
      const selection = this.currentSelection();
      untracked(() => {
        if (selection && selection.activities.length > 0) {
          this.currentOccurrences.set(generateMockScheduleForList(selection.activities));
          this.availabilityStatus.set({});
          this.cardConfigs.set({});
          this.focusedCardId.set(null);
        } else {
          this.currentOccurrences.set([]);
        }
      });
    });
  }

  getStatus(id: string): AvailabilityStatus {
    return this.availabilityStatus()[id] || 'idle';
  }

  getConfig(id: string): CardRecurrenceConfig {
    return this.cardConfigs()[id] || { 
      type: 'single', 
      endCondition: 'by_count', 
      count: 3, 
      endDate: '' 
    };
  }

  async checkAvailability(occ: Occurrence) {
    if (this.isPanelBusy() || this.getStatus(occ.id) !== 'idle') return;

    // Start Focus
    this.focusedCardId.set(occ.id);
    this.loadingCardId.set(occ.id);
    this.availabilityStatus.update(s => ({ ...s, [occ.id]: 'loading' }));
    
    try {
      await new Promise(resolve => setTimeout(resolve, 1000));

      const activity = this.currentSelection()?.activities.find(a => a.id === occ.activityTypeId);
      const isFull = activity ? occ.enrolledCount >= activity.capacity : true;

      this.availabilityStatus.update(s => ({ ...s, [occ.id]: isFull ? 'full' : 'available' }));
      
      if (!isFull) {
        // KEEP focus if available, user needs to interact
        const defaultEndDate = new Date(occ.start);
        defaultEndDate.setDate(defaultEndDate.getDate() + 14);
        this.cardConfigs.update(configs => ({
          ...configs,
          [occ.id]: {
            type: 'single',
            endCondition: 'by_count',
            count: 3,
            endDate: defaultEndDate.toISOString().split('T')[0]
          }
        }));
      } else {
        // Release focus if full, so user can pick another
        this.focusedCardId.set(null);
      }
    } finally {
      this.loadingCardId.set(null);
    }
  }

  handleEnroll(event: { occurrence: Occurrence, config: CardRecurrenceConfig }) {
    const { occurrence, config } = event;
    this.cardConfigs.update(c => ({...c, [occurrence.id]: config }));
    this.availabilityStatus.update(s => ({ ...s, [occurrence.id]: 'enrolled' }));

    const activityName = this.getActivityName(occurrence.activityTypeId);
    const patientName = this.patient().name;
    
    let details = '';

    if (config.type === 'single') {
        const dateString = formatDate(occurrence.start, 'EEEE d MMMM', 'fr-FR');
        details = dateString;
    } else {
        const dayName = formatDate(occurrence.start, 'EEEE', 'fr-FR');
        if (config.endCondition === 'no_end_date') {
            details = `tous les ${dayName}`;
        } else {
            const endDateFormatted = formatDate(config.endDate, 'd MMMM yyyy', 'fr-FR');
            details = `tous les ${dayName} jusqu'au ${endDateFormatted}`;
        }
    }

    const message = `${patientName} est inscrit à "${activityName}, ${details}"`;
    this.enrollmentConfirmation.update(m => ({ ...m, [occurrence.id]: message }));
    
    // Release focus on success
    this.focusedCardId.set(null);
  }

  handleCancel(occ: Occurrence) {
    this.availabilityStatus.update(s => ({ ...s, [occ.id]: 'idle' }));
    // Release focus on cancel
    this.focusedCardId.set(null);
  }

  handleConfigChange(event: { occId: string, newConfig: Partial<CardRecurrenceConfig> }) {
    this.cardConfigs.update(configs => ({
      ...configs,
      [event.occId]: { ...this.getConfig(event.occId), ...event.newConfig }
    }));
  }

  onSearch(e: Event) { this.searchTerm.set((e.target as HTMLInputElement).value); }
  isExpanded(id: string) { return this.expandedNodes().has(id); }

  toggleExpand(id: string, event: Event) {
    event.stopPropagation();
    const next = new Set(this.expandedNodes());
    next.has(id) ? next.delete(id) : next.add(id);
    this.expandedNodes.set(next);
  }

  selectNode(node: HierarchyNode) {
    this.currentSelection.set({ activities: getActivitiesFromNode(node), selectedName: node.name });
    this.view.set('occurrence');
  }

  getActivityName(typeId: string) {
    return this.currentSelection()?.activities.find(a => a.id === typeId)?.name || '';
  }

  goBack() { this.view.set('activity'); }
  handleClose() { this.close.emit(); }
  handleCreateNew() {
    const sel = this.currentSelection();
    if (sel && sel.activities.length > 0) this.createNewRdv.emit(sel.activities[0]);
  }
}
