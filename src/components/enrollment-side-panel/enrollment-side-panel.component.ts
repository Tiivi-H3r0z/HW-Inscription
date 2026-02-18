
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
  template: `
<div class="side-panel-backdrop" (click)="handleClose()">
  <div class="side-panel" (click)="$event.stopPropagation()">

    <!-- HEADER -->
    <header class="panel-header">
      <div class="header-content">
        @if (view() === 'occurrence') {
          <button class="btn-icon back-btn" (click)="goBack()" title="Retour">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor"><path fill-rule="evenodd" d="M9.78 4.22a.75.75 0 0 1 0 1.06L7.06 8l2.72 2.72a.75.75 0 1 1-1.06 1.06L5.47 8.53a.75.75 0 0 1 0-1.06l3.25-3.25a.75.75 0 0 1 1.06 0Z" clip-rule="evenodd" /></svg>
          </button>
          <h2 class="panel-title">{{ currentSelection()?.selectedName }}</h2>
        } @else {
          <h2 class="panel-title">Sélectionner une activité</h2>
        }
      </div>
      <button class="btn-icon close-btn" (click)="handleClose()" title="Fermer">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor"><path fill-rule="evenodd" d="M4.22 4.22a.75.75 0 0 1 1.06 0L8 6.94l2.72-2.72a.75.75 0 1 1-1.06 1.06L9.06 8l2.72 2.72a.75.75 0 1 1-1.06 1.06L8 9.06l-2.72 2.72a.75.75 0 0 1-1.06-1.06L6.94 8 4.22 5.28a.75.75 0 0 1 0-1.06Z" clip-rule="evenodd" /></svg>
      </button>
    </header>

    <!-- BODY -->
    <div class="panel-body">
      
      <!-- VUE 1 : ARBORESCENCE -->
      <div class="view-container" [class.active]="view() === 'activity'" [class.slide-out]="view() === 'occurrence'">
        <div class="search-section">
          <div class="search-wrapper">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" class="search-icon"><path fill-rule="evenodd" d="M9.965 11.026a5 5 0 1 1 1.06-1.06l2.755 2.754a.75.75 0 0 0-1.06-1.06l-2.755-2.754ZM10.5 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0Z" clip-rule="evenodd" /></svg>
            <input type="text" placeholder="Rechercher un atelier..." class="hw-input" [value]="searchTerm()" (input)="onSearch($event)">
          </div>
        </div>

        <div class="hierarchy-scroll">
          @for (cat of hierarchy; track cat.id) {
            <div class="row-container level-1" [class.is-expanded]="isExpanded(cat.id)">
              <button class="toggle-action" (click)="toggleExpand(cat.id, $event)" [attr.aria-expanded]="isExpanded(cat.id) ? 'true' : 'false'">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" class="chevron"><path fill-rule="evenodd" d="M6.22 4.22a.75.75 0 0 0 0 1.06L8.94 8l-2.72 2.72a.75.75 0 1 0 1.06 1.06L10.53 8.53a.75.75 0 0 0 0-1.06L7.28 4.22a.75.75 0 0 0-1.06 0Z" clip-rule="evenodd" /></svg>
              </button>
              <div class="select-action" (click)="selectNode(cat)">
                <span class="node-text">{{ cat.name }}</span>
              </div>
            </div>

            @if (isExpanded(cat.id)) {
              <div class="sub-levels">
                @for (sub of cat.children; track sub.id) {
                  <div class="row-container level-2" [class.is-expanded]="isExpanded(sub.id)">
                    <button class="toggle-action" (click)="toggleExpand(sub.id, $event)">
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" class="chevron"><path fill-rule="evenodd" d="M6.22 4.22a.75.75 0 0 0 0 1.06L8.94 8l-2.72 2.72a.75.75 0 1 0 1.06 1.06L10.53 8.53a.75.75 0 0 0 0-1.06L7.28 4.22a.75.75 0 0 0-1.06 0Z" clip-rule="evenodd" /></svg>
                    </button>
                    <div class="select-action" (click)="selectNode(sub)">
                      <span class="node-text">{{ sub.name }}</span>
                    </div>
                  </div>

                  @if (isExpanded(sub.id)) {
                    <div class="sub-levels">
                      @for (act of sub.children; track act.id) {
                        <div class="row-container level-3">
                          <div class="indent-spacer"></div>
                          <div class="select-action" (click)="selectNode(act)">
                            <span class="node-text">{{ act.name }}</span>
                          </div>
                        </div>
                      }
                    </div>
                  }
                }
              </div>
            }
          }
        </div>
      </div>

      <!-- VUE 2 : PLANNING -->
      <div class="view-container" [class.active]="view() === 'occurrence'">
        
        <!-- Focus Overlay: Appears only when a card is focused (loading or available selection) -->
        @if (focusedCardId() !== null) {
          <div class="focus-overlay"></div>
        }

        <div class="scrollable-content">
          @for (month of groupedOccurrences(); track month.monthLabel) {
            <div class="month-sep">{{ month.monthLabel }}</div>
            @for (day of month.days; track day.dayKey) {
              <div class="day-group">
                <div class="date-side">
                  <span class="day-num">{{ day.dayNumber }}</span>
                  <span class="day-label">{{ day.dayName }}</span>
                </div>
                <div class="cards-side">
                  @for (occ of day.occurrences; track occ.id) {
                    <app-appointment-card
                      [occurrence]="occ"
                      [status]="getStatus(occ.id)"
                      [config]="getConfig(occ.id)"
                      [isLoading]="loadingCardId() === occ.id"
                      [isFocused]="focusedCardId() === occ.id"
                      [activityName]="getActivityName(occ.activityTypeId)"
                      [confirmationMessage]="enrollmentConfirmation()[occ.id] || ''"
                      (checkAvailabilityRequest)="checkAvailability($event)"
                      (enrollRequest)="handleEnroll($event)"
                      (cancelRequest)="handleCancel($event)"
                      (configChange)="handleConfigChange($event)">
                    </app-appointment-card>
                  }
                </div>
              </div>
            }
          } @empty {
            <div class="empty-state">Aucune séance trouvée pour cette sélection.</div>
          }
        </div>

        <footer class="sticky-footer">
          <button class="hw-btn hw-btn-primary hw-btn-full" (click)="handleCreateNew()">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" class="icon-plus"><path d="M8.75 3.75a.75.75 0 0 0-1.5 0v3.5h-3.5a.75.75 0 0 0 0 1.5h3.5v3.5a.75.75 0 0 0 1.5 0v-3.5h3.5a.75.75 0 0 0 0-1.5h-3.5v-3.5Z" /></svg>
            <span>Créer un nouveau RDV</span>
          </button>
        </footer>
      </div>

    </div>
  </div>
</div>
  `,
  styles: [`
    /* FONDATIONS & LAYOUT */
    :host { 
      position: fixed; inset: 0; z-index: 1050; 
      --panel-padding: 1.25rem; /* 20px */
    }
    .side-panel-backdrop { 
      position: absolute; inset: 0; 
      background: rgba(0,0,0,0.4); 
      animation: fadeIn 0.2s ease; 
    }
    .side-panel { 
      position: absolute; top: 0; right: 0; bottom: 0; 
      width: 400px; 
      background: white; 
      box-shadow: -5px 0 20px rgba(0,0,0,0.08); 
      display: flex; flex-direction: column; 
      transform: translateX(100%); 
      animation: slideIn 0.3s cubic-bezier(0.4, 0, 0.2, 1) forwards; 
    }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes slideIn { from { transform: translateX(100%); } to { transform: translateX(0); } }

    /* HEADER */
    .panel-header { 
      display: flex; align-items: center; justify-content: space-between; 
      padding: 0 var(--panel-padding); 
      border-bottom: 1px solid var(--border-color); 
      height: 60px; 
      flex-shrink: 0; 
    }
    .header-content { display: flex; align-items: center; gap: 0.5rem; overflow: hidden; }
    .panel-title { 
      font-size: 1.125rem; font-weight: 600; 
      color: var(--text-primary); margin: 0; 
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis; 
    }
    .btn-icon { 
      width: 32px; height: 32px; background: none; border: none; padding: 0; 
      border-radius: 50%; cursor: pointer; color: var(--text-secondary); 
      display: flex; align-items: center; justify-content: center; transition: background-color 0.2s;
    }
    .btn-icon:hover { background: var(--app-bg); color: var(--text-primary); }
    .btn-icon svg { width: 18px; }

    /* BODY & VIEWS */
    .panel-body { flex-grow: 1; position: relative; overflow: hidden; }
    .view-container { 
      position: absolute; inset: 0; background: white; 
      transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.2s; 
      display: flex; flex-direction: column; 
    }
    .view-container:not(.active) { transform: translateX(100%); opacity: 0; pointer-events: none; }
    .view-container.active { transform: translateX(0); opacity: 1; }
    .view-container.slide-out { transform: translateX(-100%); opacity: 0; }

    /* VIEW 1: HIERARCHY */
    .search-section { padding: var(--panel-padding) var(--panel-padding) 0.5rem; }
    .search-wrapper { position: relative; }
    .search-icon { position: absolute; top: 50%; left: 0.75rem; transform: translateY(-50%); width: 14px; color: var(--text-placeholder); }
    .hw-input { 
      width: 100%; height: 32px; padding: 0 1rem 0 2.25rem; 
      border: 1px solid var(--border-color); border-radius: 6px; 
      background: var(--app-bg); font-size: 13px; color: var(--text-primary); outline: none;
      transition: all 0.2s;
    }
    .hw-input:focus { border-color: var(--indigo-deep); background: #fff; box-shadow: 0 0 0 2px var(--indigo-soft); }

    .hierarchy-scroll { padding: 0.5rem var(--panel-padding) var(--panel-padding); overflow-y: auto; flex-grow: 1; }
    .row-container { 
      display: flex; align-items: stretch; min-height: 36px; border-radius: 6px; 
      margin-bottom: 2px;
    }
    .sub-levels { padding-left: 24px; }

    .toggle-action { 
      width: 32px; display: flex; align-items: center; justify-content: center; 
      background: none; border: none; cursor: pointer; color: var(--text-secondary); 
      transition: background 0.15s; flex-shrink: 0;
    }
    .toggle-action:hover { background: rgba(0,0,0,0.04); color: var(--text-primary); }
    .select-action { 
      flex-grow: 1; display: flex; align-items: center; 
      padding: 0 0.75rem; cursor: pointer; transition: background 0.15s; 
      border-radius: 6px;
    }
    .select-action:hover { background: var(--indigo-soft); }

    .chevron { width: 12px; transition: transform 0.2s cubic-bezier(0.4, 0, 0.2, 1); }
    .is-expanded > .toggle-action .chevron { transform: rotate(90deg); }

    .node-text { font-size: 13px; color: var(--text-primary); font-weight: 400; }
    .level-1 > .select-action .node-text { font-weight: 700; font-size: 14px; }
    
    .indent-spacer {
      width: 32px; /* Match .toggle-action width for alignment */
      flex-shrink: 0;
    }

    /* VIEW 2: PLANNING */
    .scrollable-content { flex-grow: 1; overflow-y: auto; padding: 0 var(--panel-padding); }
    .month-sep { 
      position: sticky; top: 0; z-index: 10; background: rgba(255,255,255,0.85); backdrop-filter: blur(4px);
      padding: 0.75rem 0; margin: 0; 
      border-bottom: 1px solid var(--border-color); 
      font-weight: 700; font-size: 11px; color: var(--text-secondary); 
      text-transform: uppercase; letter-spacing: 0.5px;
    }
    .day-group { display: flex; gap: 1rem; margin-bottom: 1rem; padding-top: 1rem; }
    .date-side { width: 44px; display: flex; flex-direction: column; align-items: center; padding-top: 4px; flex-shrink: 0; }
    .day-num { font-size: 1.25rem; font-weight: 800; color: var(--text-primary); line-height: 1; }
    .day-label { font-size: 10px; text-transform: capitalize; color: var(--text-secondary); font-weight: 600; }
    .cards-side { 
      flex-grow: 1; display: flex; flex-direction: column; gap: 0.75rem; 
      border-left: 2px solid var(--border-color); padding-left: 1rem;
    }
    
    /* FOOTER & BUTTONS */
    .sticky-footer { flex-shrink: 0; padding: 1rem var(--panel-padding) 1.25rem; border-top: 1px solid var(--border-color); background: white; z-index: 20; box-shadow: 0 -4px 12px rgba(0,0,0,0.05); }
    .hw-btn { display: inline-flex; align-items: center; justify-content: center; padding: 0 0.875rem; font-size: 12px; font-weight: 600; border-radius: 6px; border: 1px solid transparent; cursor: pointer; transition: all 0.2s; white-space: nowrap; }
    .hw-btn svg { width: 14px; height: 14px; }
    .hw-btn-primary { background-color: var(--indigo-deep); color: white; border-color: var(--indigo-deep); }
    .hw-btn-primary:hover { filter: brightness(1.1); }
    .hw-btn-full { width: 100%; height: 32px; gap: 0.5rem; }

    .empty-state { text-align: center; padding: 3rem 1.5rem; color: var(--text-secondary); font-size: 13px; font-style: italic; }

    /* FOCUS OVERLAY */
    .focus-overlay {
      position: absolute;
      inset: 0;
      background: rgba(243, 244, 246, 0.75);
      z-index: 40;
      animation: fadeIn 0.15s;
    }
  `]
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
