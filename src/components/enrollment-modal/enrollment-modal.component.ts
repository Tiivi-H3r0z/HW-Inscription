
import { Component, ChangeDetectionStrategy, signal, computed, output, effect, input, untracked } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface Patient {
  id: number;
  lastName: string;
  firstName: string;
  name: string; // Kept as "LASTNAME, FIRSTNAME" for sorting
  gender: 'M' | 'F';
  birthDate: string; // DD/MM/YYYY
  room: string;
  sector: string;
  service: string;
  responsibleDoctor: string;
  alerts: { icon: string; color: string; tooltip: string }[]; // Using text-based icons
  isEnrolled: boolean;
}

export interface Activity {
  name: string;
  date: string; // Formatted date string for display
  time: string;
  start: Date; // Raw start date object for logic
  capacity: number;
  isRecurring: boolean;
  recurrenceEndDate?: Date;
}

export type EnrollmentScope = 
  | { type: 'this_event_only' }
  | { type: 'this_and_future', endCondition: 
      | { type: 'by_date', date: string }
      | { type: 'by_count', count: number }
      | { type: 'no_end_date' }
    };

@Component({
  selector: 'app-enrollment-modal',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
<div class="modal-backdrop" (click)="onCancel()">
  <div class="modal-content" (click)="$event.stopPropagation()">

    <!-- HEADER -->
    <header class="modal-header">
      <div>
        <h2 class="activity-title">{{ activity().name }}</h2>
        <p class="activity-meta">{{ activity().date }} • {{ activity().time }}</p>
      </div>
    </header>

    <!-- MODAL BODY -->
    <div class="modal-body">
      <!-- FOCUS PATIENT SECTION -->
      @if (focusPatient(); as fp) {
        @if (!fp.isEnrolled) {
          <section class="focus-patient-section">
            <h3 class="section-label">Inscription du patient</h3>
            <div class="patient-card">
              <div class="patient-info">
                <span class="patient-name"><strong>{{ fp.lastName }}</strong> {{ fp.firstName }}</span>
                <span class="patient-meta">{{ fp.room }} • {{ fp.sector }}</span>
              </div>
              <div class="patient-actions">
                <button class="btn btn-primary" (click)="toggleEnrollment(fp.id)">
                  Ajouter à la liste
                </button>
              </div>
            </div>
          </section>
        }
      }

      <!-- RECURRENCE SCOPE SECTION -->
      @if(activity().isRecurring) {
        <section class="recurrence-section">
          <div class="recurrence-group">
            <div class="recurrence-info">
               <span class="info-icon">🗓️</span>
               <p><strong>Récurrence :</strong> {{ recurrenceDescription() }}</p>
            </div>
          
            <div class="enrollment-options">
              <div class="radio-option" [class.active]="enrollmentType() === 'single'" (click)="enrollmentType.set('single')">
                <input type="radio" id="enroll-single" name="enrollmentType" value="single" [checked]="enrollmentType() === 'single'">
                <label for="enroll-single">
                  <span class="radio-title">Uniquement à cette séance</span>
                </label>
              </div>
              
              <div class="radio-option" [class.active]="enrollmentType() === 'series'" (click)="enrollmentType.set('series')">
                 <input type="radio" id="enroll-series" name="enrollmentType" value="series" [checked]="enrollmentType() === 'series'">
                 <label for="enroll-series">
                  <span class="radio-title">Plusieurs séances</span>
                </label>
              </div>
            </div>
          </div>

          @if (enrollmentType() === 'series') {
            <div class="series-options-panel">
              <div class="series-end-options">
                <div class="radio-option-inline" [class.active]="seriesEndCondition() === 'by_count'" (click)="seriesEndCondition.set('by_count')">
                  <input type="radio" id="end-by-count" name="seriesEndCondition" value="by_count" [checked]="seriesEndCondition() === 'by_count'">
                  <label for="end-by-count">Spécifier le nombre de séances</label>
                </div>
                <div class="radio-option-inline" [class.active]="seriesEndCondition() === 'no_end_date'" (click)="seriesEndCondition.set('no_end_date')">
                  <input type="radio" id="end-none" name="seriesEndCondition" value="no_end_date" [checked]="seriesEndCondition() === 'no_end_date'">
                  <label for="end-none">Pas de date de fin</label>
                </div>
              </div>

              @if (seriesEndCondition() === 'by_count') {
                <div class="series-options-sentence">
                  <div class="stepper-group">
                    <button class="stepper-btn" (click)="decrementSessions()" title="Moins de séances">
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor"><path d="M3.75 7.25a.75.75 0 0 0 0 1.5h8.5a.75.75 0 0 0 0-1.5h-8.5Z" /></svg>
                    </button>
                    <input type="number" class="count-input-clean" min="1" [value]="seriesSessionCount()" (input)="onSeriesCountInput($event)">
                    <button class="stepper-btn" (click)="incrementSessions()" title="Plus de séances">
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor"><path d="M8.75 3.75a.75.75 0 0 0-1.5 0v3.5h-3.5a.75.75 0 0 0 0 1.5h3.5v3.5a.75.75 0 0 0 1.5 0v-3.5h3.5a.75.75 0 0 0 0-1.5h-3.5v-3.5Z" /></svg>
                    </button>
                  </div>
                  
                  <span class="sentence-text">séances, jusqu'au</span>

                  <div class="date-picker-wrapper">
                    <input type="date" class="form-input-inline date-input-clean" [value]="seriesEndDate()" (input)="onSeriesDateInput($event)">
                  </div>
                </div>
              }
            </div>
          }
        </section>
      }

      <!-- PATIENT ENROLLMENT SECTION -->
      <section class="patient-enrollment-section">
        
        <div class="patient-list-container">
          <div class="search-container">
            <div class="search-wrapper">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" class="search-icon">
                <path fill-rule="evenodd" d="M9.965 11.026a5 5 0 1 1 1.06-1.06l2.755 2.754a.75.75 M10.5 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0Z" clip-rule="evenodd" />
              </svg>
              <input type="text" class="form-input" placeholder="Rechercher un patient..." [value]="searchTerm()" (input)="onSearch($event)">
            </div>

            <div class="list-capacity-counter">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" class="icon">
                  <path d="M8 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM12.735 14c.618 0 1.093-.561.872-1.139a6.002 6.002 0 0 0-11.215 0c-.22.578.255 1.139.872 1.139h9.47Z" />
              </svg>
              <span class="counter-text"><strong>{{ enrolledCount() }} / {{ activity().capacity }}</strong> inscrits</span>
            </div>

            <button class="btn btn-primary btn-add-patient">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor"><path d="M8.75 3.75a.75.75 0 0 0-1.5 0v3.5h-3.5a.75.75 0 0 0 0 1.5h3.5v3.5a.75.75 0 0 0 1.5 0v-3.5h3.5a.75.75 0 0 0 0-1.5h-3.5v-3.5Z" /></svg>
              <span>Ajouter un patient</span>
            </button>
          </div>
          
          <ul class="patient-list">
            <li class="patient-list-header">
              <span>Patient</span>
              <span>Service</span>
              <span>Médecin responsable</span>
              <span>Lit</span>
              <span></span>
            </li>
            @for (patient of enrolledDisplayList(); track patient.id) {
              <li class="patient-row" 
                  [class.is-focus-patient]="focusPatient() && patient.id === focusPatient()!.id">
                <div class="patient-col name">
                  <span><strong>{{ patient.lastName }}</strong> {{ patient.firstName }}</span>
                  <span class="patient-subline">{{ patient.gender }} • né(e) le {{ patient.birthDate }}</span>
                </div>
                <div class="patient-col service">{{ patient.service }}</div>
                <div class="patient-col doctor">{{ patient.responsibleDoctor }}</div>
                <div class="patient-col room">{{ patient.room }}</div>
                <div class="patient-col actions">
                  <button class="btn-icon is-remove" (click)="toggleEnrollment(patient.id)" title="Supprimer l'inscription">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor"><path d="M11 1.75V3h2.25a.75.75 0 0 1 0 1.5H2.75a.75.75 0 0 1 0-1.5H5V1.75C5 .784 5.784 0 6.75 0h2.5C10.216 0 11 .784 11 1.75ZM4.496 6.675l.66 6.6a.75.75 0 0 0 .746.725h3.196a.75.75 0 0 0 .746-.725l.66-6.6a.75.75 0 0 0-1.492-.15l-.66 6.6H5.808l-.66-6.6a.75.75 0 0 0-1.492.15Z"/></svg>
                  </button>
                </div>
              </li>
            }

            @if (enrolledDisplayList().length === 0) {
               <li class="empty-state">Aucun patient inscrit.</li>
            }
          </ul>
        </div>
      </section>

    </div>

    <!-- FOOTER -->
    <footer class="modal-footer">
      <button class="btn btn-outline" (click)="onCancel()">Annuler</button>
      <button class="btn btn-primary" (click)="onConfirm()" [disabled]="!hasChanges()">Confirmer les inscriptions</button>
    </footer>

  </div>
</div>
  `,
  styles: [`
/* Modal Layout & Backdrop */
.modal-backdrop {
  position: fixed;
  inset: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal-content {
  background-color: var(--card-bg);
  border-radius: 8px;
  width: 90vw;
  max-width: 920px;
  height: 90vh;
  max-height: 750px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1);
}

/* Modal Header */
.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.75rem 1.5rem;
  background-color: var(--indigo-deep);
  color: white;
  flex-shrink: 0;
}

.activity-title {
  font-size: 1.25rem;
  font-weight: 600;
  margin: 0;
  line-height: 1.2;
}

.activity-meta {
  font-size: 12px;
  opacity: 0.9;
  margin: 2px 0 0;
}

/* Modal Body */
.modal-body {
  padding: 1rem 1.5rem;
  overflow-y: hidden;
  flex-grow: 1;
  display: flex;
  flex-direction: column;
  background-color: var(--app-bg);
}

.section-label {
  font-size: 11px;
  font-weight: 600;
  color: var(--text-secondary);
  margin: 0 0 0.5rem 0;
}

/* Focus Patient Card */
.focus-patient-section {
  margin-bottom: 1rem;
  flex-shrink: 0;
}

.patient-card {
  background-color: white;
  border: 1px solid var(--border-color);
  border-left: 4px solid var(--indigo-deep);
  border-radius: 6px;
  padding: 0.5rem 1rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.patient-card .patient-name {
    font-size: 14px;
    color: var(--text-primary);
}
.patient-card .patient-meta {
    font-size: 12px;
    color: var(--text-secondary);
}
.patient-card .patient-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

/* Recurrence Section */
.recurrence-section {
  margin-bottom: 1.25rem;
  flex-shrink: 0;
}

.recurrence-group {
  background-color: white;
  border: 1px solid var(--border-color);
  border-radius: 6px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.recurrence-info {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  background-color: var(--app-bg);
  padding: 0.5rem 0.75rem;
  border-bottom: 1px solid var(--border-color);
  font-size: 12px;
}
.recurrence-info p {
  margin: 0;
  color: var(--text-secondary);
}
.recurrence-info strong {
  color: var(--text-primary);
}
.info-icon { font-size: 12px; }

.enrollment-options {
  display: flex;
  padding: 0.5rem;
  gap: 0.5rem;
}

.radio-option {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 0.75rem;
  background-color: white;
  border: 1px solid var(--border-color);
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
  height: 32px;
}
.radio-option.active {
  border-color: var(--indigo-deep);
  background-color: var(--indigo-soft);
  color: var(--indigo-deep);
}
.radio-option:hover {
  border-color: var(--indigo-deep);
}
.radio-option input[type="radio"] {
  accent-color: var(--indigo-deep);
  margin: 0;
}
.radio-title {
  font-weight: 500;
  font-size: 12px;
  color: inherit;
  white-space: nowrap;
}

/* Series Options Panel */
.series-options-panel {
  background-color: white;
  border: 1px solid var(--border-color);
  border-top: none;
  border-bottom-left-radius: 6px;
  border-bottom-right-radius: 6px;
  padding: 0.75rem 1rem;
}
.recurrence-group:has(+ .series-options-panel) {
  border-bottom-left-radius: 0;
  border-bottom-right-radius: 0;
}

.series-end-options {
  display: flex;
  gap: 1.5rem;
  margin-bottom: 0.75rem;
}

.radio-option-inline {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 13px;
  cursor: pointer;
}
.radio-option-inline input[type="radio"] {
  accent-color: var(--indigo-deep);
  margin: 0;
}
.radio-option-inline label {
  font-weight: 500;
  color: var(--text-secondary);
  cursor: pointer;
}
.radio-option-inline.active label {
  color: var(--text-primary);
}


.series-options-sentence {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  font-size: 13px;
  color: var(--text-primary);
}
.sentence-text {
  font-weight: 500;
}

/* Stepper Control */
.stepper-group {
  display: flex;
  align-items: center;
  border: 1px solid var(--border-color);
  background-color: white;
  border-radius: 6px;
  overflow: hidden;
  height: 30px; /* Slightly taller for better visibility */
  box-shadow: 0 1px 2px rgba(0,0,0,0.05);
}

.stepper-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 100%;
  border: none;
  background: #f8fafc;
  color: var(--indigo-deep);
  cursor: pointer;
  transition: background-color 0.2s;
  border-right: 1px solid var(--border-color);
}
.stepper-btn:last-child {
  border-right: none;
  border-left: 1px solid var(--border-color);
}

.stepper-btn:hover {
  background-color: var(--indigo-soft);
}
.stepper-btn svg {
  width: 14px;
  height: 14px;
}

.count-input-clean {
  width: 40px;
  height: 100%;
  border: none;
  background: white;
  color: var(--text-primary);
  text-align: center;
  font-size: 13px;
  font-weight: 600;
  padding: 0;
  outline: none;
  appearance: textfield;
  -moz-appearance: textfield;
}
.count-input-clean::-webkit-inner-spin-button, 
.count-input-clean::-webkit-outer-spin-button { 
  -webkit-appearance: none; 
  margin: 0; 
}

.date-input-clean {
  height: 30px;
  padding: 0 0.5rem;
  border: 1px solid var(--border-color);
  background-color: var(--app-bg);
  border-radius: 6px;
  font-size: 12px;
  color: var(--text-primary);
  outline: none;
  width: 130px;
}
.date-input-clean:focus {
  border-color: var(--indigo-deep);
  background-color: white;
}

/* Patient Enrollment Section */
.patient-enrollment-section {
  flex-grow: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.patient-list-container {
  background-color: white;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  flex-grow: 1;
  min-height: 0;
}

.search-container {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 0.5rem 1rem;
  border-bottom: 1px solid var(--border-color);
  flex-shrink: 0;
}

.search-wrapper {
  position: relative;
  width: 280px;
  flex-shrink: 0;
}
.search-icon {
  position: absolute;
  top: 50%;
  left: 0.75rem;
  transform: translateY(-50%);
  width: 14px;
  height: 14px;
  color: var(--text-secondary);
}

.form-input {
  height: 32px;
  width: 100%;
  padding-left: 2.25rem;
  padding-right: 0.75rem;
  border: 1px solid var(--border-color);
  background-color: var(--app-bg);
  border-radius: 6px;
  font-size: 13px;
  color: var(--text-primary);
  outline: none;
}

/* Capacity Counter Badge */
.list-capacity-counter {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 13px;
  color: var(--indigo-deep);
  background-color: var(--indigo-soft);
  padding: 0 0.75rem;
  height: 32px;
  border-radius: 6px;
  white-space: nowrap;
  flex-shrink: 0;
}
.list-capacity-counter .icon { width: 14px; height: 14px; color: var(--indigo-deep); }
.list-capacity-counter strong { font-weight: 700; }

.btn-add-patient {
  margin-left: auto;
  gap: 0.5rem;
  flex-shrink: 0;
}

/* Table styles */
.patient-list-header {
  display: grid;
  grid-template-columns: 3fr 1.5fr 2fr 1fr 40px;
  gap: 1rem;
  padding: 0.5rem 1rem;
  background-color: #f8fafc;
  border-bottom: 1px solid var(--border-color);
  font-size: 11px;
  font-weight: 600;
  color: var(--text-secondary);
  position: sticky;
  top: 0;
  z-index: 10;
  list-style-type: none;
}

.patient-list {
  list-style: none;
  margin: 0;
  padding: 0;
  overflow-y: auto;
  flex-grow: 1;
}

.patient-row {
  display: grid;
  grid-template-columns: 3fr 1.5fr 2fr 1fr 40px;
  gap: 1rem;
  align-items: center;
  padding: 0.5rem 1rem;
  border-bottom: 1px solid var(--border-color);
  font-size: 12px;
}
.patient-row:hover { background-color: #f0f9ff; }
.patient-row.is-focus-patient {
  background-color: var(--indigo-soft);
  border-left: 3px solid var(--indigo-deep);
}

.patient-col {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--text-secondary);
}
.patient-col.name { color: var(--text-primary); font-weight: 500; }
.patient-col.name strong { font-weight: 700; }
.patient-subline { font-size: 11px; color: var(--text-secondary); display: block; }

.empty-state {
  text-align: center;
  padding: 2.5rem;
  color: var(--text-secondary);
  font-size: 13px;
}

/* Modal Footer */
.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  padding: 1rem 1.5rem;
  border-top: 1px solid var(--border-color);
  background-color: white;
  flex-shrink: 0;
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

.btn-primary { background-color: var(--indigo-deep); color: white; border-color: var(--indigo-deep); }
.btn-outline { background-color: white; color: var(--text-primary); border-color: var(--border-color); }

.btn:disabled {
  background-color: #ebedf2;
  color: #747d8c;
  border-color: #adb5bd;
  cursor: not-allowed;
}

.btn-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 4px;
  border: 1px solid var(--border-color);
  background-color: white;
  color: var(--text-secondary);
}
.btn-icon:hover { color: var(--indigo-deep); background-color: var(--indigo-soft); }
.btn-icon svg { width: 14px; height: 14px; }
.btn-icon.is-remove:hover { background-color: var(--error-bg); color: var(--error-text); }
  `]
})
export class EnrollmentModalComponent {
  activity = input.required<Activity>();
  focusPatient = input<Patient | null>(null);
  close = output<void>();
  confirm = output<{ enrolled: number[], unenrolled: number[], scope: EnrollmentScope }>();

  // --- MOCK DATA ---
  private initialPatients: Patient[] = [
      { id: 1, lastName: 'BLOT', firstName: 'MARCELLE', name: 'BLOT, MARCELLE', gender: 'F', birthDate: '15/05/1945', room: 'CH 201', sector: 'Secteur A', service: 'MEDECINE', responsibleDoctor: 'VIEUX PATRICE', alerts: [], isEnrolled: true },
      { id: 2, lastName: 'BONNEL', firstName: 'FRANCINE', name: 'BONNEL, FRANCINE', gender: 'F', birthDate: '22/09/1952', room: 'CH 202', sector: 'Secteur B', service: 'CHIRURGIE', responsibleDoctor: 'AIEM ALAIN', alerts: [{ icon: 'Cardio', color: 'orange', tooltip: 'Surveillance cardiaque'}], isEnrolled: true },
      { id: 3, lastName: 'BOUDIAR', firstName: 'CHRISTIAN', name: 'BOUDIAR, CHRISTIAN', gender: 'M', birthDate: '01/01/1960', room: 'CH 203', sector: 'Secteur A', service: 'PEDIATRIE', responsibleDoctor: 'DUPONT MARIE', alerts: [], isEnrolled: true },
      { id: 4, lastName: 'BLANCHARD', firstName: 'JOSETTE', name: 'BLANCHARD, JOSETTE', gender: 'F', birthDate: '12/03/1938', room: 'CH 301', sector: 'Secteur C', service: 'GERIATRIE', responsibleDoctor: 'MARTIN LUC', alerts: [{ icon: 'Chute', color: '#D32F2F', tooltip: 'Risque de chute élevé'}], isEnrolled: true },
      { id: 5, lastName: 'BONNEL', firstName: 'REGINE', name: 'BONNEL, REGINE', gender: 'F', birthDate: '30/07/1948', room: 'CH 302', sector: 'Secteur B', service: 'MEDECINE', responsibleDoctor: 'VIEUX PATRICE', alerts: [], isEnrolled: true },
      { id: 6, lastName: 'BRETEZ', firstName: 'HELENE', name: 'BRETEZ, HELENE', gender: 'F', birthDate: '18/11/1955', room: 'CH 303', sector: 'Secteur A', service: 'CHIRURGIE', responsibleDoctor: 'AIEM ALAIN', alerts: [], isEnrolled: false },
      { id: 7, lastName: 'BOUCHIKHCHAME', firstName: 'HELENE', name: 'BOUCHIKHCHAME, HELENE', gender: 'F', birthDate: '05/02/1963', room: 'CH 401', sector: 'Secteur C', service: 'PEDIATRIE', responsibleDoctor: 'DUPONT MARIE', alerts: [], isEnrolled: false },
      { id: 8, lastName: 'BAETZ', firstName: 'NICOLE', name: 'BAETZ, NICOLE', gender: 'F', birthDate: '25/08/1949', room: 'CH 402', sector: 'Secteur B', service: 'GERIATRIE', responsibleDoctor: 'MARTIN LUC', alerts: [{ icon: 'Allergie', color: 'goldenrod', tooltip: 'Allergies connues'}], isEnrolled: false },
  ];

  private workingCopyPatients = signal<Patient[]>([]);
  
  // --- INITIAL STATE FOR CHANGE TRACKING ---
  private initialEnrolledIds = signal<Set<number>>(new Set());
  private initialScope = signal({
    enrollmentType: 'single' as 'single' | 'series',
    seriesSessionCount: 3,
    seriesEndDate: '',
    seriesEndCondition: 'by_count' as 'by_count' | 'no_end_date'
  });

  // --- CURRENT STATE MANAGEMENT ---
  searchTerm = signal('');
  enrollmentType = signal<'single' | 'series'>('single');
  seriesEndCondition = signal<'by_count' | 'no_end_date'>('by_count');
  seriesEndDate = signal('');
  seriesSessionCount = signal<number>(3);

  enrolledCount = computed(() => this.workingCopyPatients().filter(p => p.isEnrolled).length);
  
  hasChanges = computed(() => {
    const currentEnrolled = new Set(this.workingCopyPatients().filter(p => p.isEnrolled).map(p => p.id));
    const initialEnrolled = this.initialEnrolledIds();
    
    if (currentEnrolled.size !== initialEnrolled.size) return true;
    for (const id of currentEnrolled) {
      if (!initialEnrolled.has(id)) return true;
    }

    if (this.activity().isRecurring) {
      const init = this.initialScope();
      if (this.enrollmentType() !== init.enrollmentType) return true;
      if (this.enrollmentType() === 'series') {
        if (this.seriesEndCondition() !== init.seriesEndCondition) return true;
        if (this.seriesEndCondition() === 'by_count') {
          if (this.seriesSessionCount() !== init.seriesSessionCount) return true;
          if (this.seriesEndDate() !== init.seriesEndDate) return true;
        }
      }
    }

    return false;
  });

  recurrenceDescription = computed(() => {
      if (!this.activity().isRecurring) return '';
      const day = this.activity().start.toLocaleDateString('fr-FR', { weekday: 'long' });
      const time = this.activity().start.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
      return `Répété tous les ${day}s à ${time}`;
  });

  enrolledDisplayList = computed(() => {
    const term = this.searchTerm().toLowerCase();
    const list = this.workingCopyPatients().filter(p => p.isEnrolled);
    
    const filtered = term ? list.filter(p => 
      (p.lastName.toLowerCase() + ' ' + p.firstName.toLowerCase()).includes(term) ||
      p.name.toLowerCase().includes(term)
    ) : list;

    return filtered.sort((a, b) => a.name.localeCompare(b.name));
  });

  constructor() {
    effect(() => {
      const fp = this.focusPatient();
      const allPatients = fp ? [...this.initialPatients, fp] : [...this.initialPatients];
      const patientsCopy = allPatients.map(p => ({...p, alerts: [...p.alerts]}));
      this.workingCopyPatients.set(patientsCopy);

      untracked(() => {
        // Init end date based on default count
        this.updateDateFromCount(this.seriesSessionCount());

        this.initialEnrolledIds.set(new Set(patientsCopy.filter(p => p.isEnrolled).map(p => p.id)));
        this.initialScope.set({
          enrollmentType: this.enrollmentType(),
          seriesSessionCount: this.seriesSessionCount(),
          seriesEndDate: this.seriesEndDate(),
          seriesEndCondition: this.seriesEndCondition()
        });
      });
    });
  }

  onSearch(event: Event) { this.searchTerm.set((event.target as HTMLInputElement).value); }

  private updateDateFromCount(count: number) {
    const start = this.activity().start;
    const end = new Date(start);
    // Assuming weekly recurrence
    end.setDate(start.getDate() + (count - 1) * 7);
    this.seriesEndDate.set(end.toISOString().split('T')[0]);
  }

  private updateCountFromDate(dateStr: string) {
    const start = this.activity().start;
    const end = new Date(dateStr);
    const diffInMs = end.getTime() - start.getTime();
    const diffInDays = diffInMs / (1000 * 60 * 60 * 24);
    const count = Math.max(1, Math.floor(diffInDays / 7) + 1);
    this.seriesSessionCount.set(count);
  }

  incrementSessions() {
    const newCount = this.seriesSessionCount() + 1;
    this.seriesSessionCount.set(newCount);
    this.updateDateFromCount(newCount);
  }

  decrementSessions() {
    const newCount = Math.max(1, this.seriesSessionCount() - 1);
    this.seriesSessionCount.set(newCount);
    this.updateDateFromCount(newCount);
  }

  onSeriesCountInput(event: Event) { 
    const count = Math.max(1, +(event.target as HTMLInputElement).value);
    this.seriesSessionCount.set(count);
    this.updateDateFromCount(count);
  }

  onSeriesDateInput(event: Event) { 
    const dateStr = (event.target as HTMLInputElement).value;
    if (!dateStr) return;
    this.seriesEndDate.set(dateStr);
    this.updateCountFromDate(dateStr);
  }

  toggleEnrollment(patientId: number) {
    this.workingCopyPatients.update(patients => 
      patients.map(p => p.id === patientId ? { ...p, isEnrolled: !p.isEnrolled } : p)
    );
  }

  onConfirm() {
    if (!this.hasChanges()) return;

    const fp = this.focusPatient();
    const initialPlusFocus = fp ? [...this.initialPatients, fp] : this.initialPatients;
    const initialStateMap = new Map(initialPlusFocus.map(p => [p.id, p.isEnrolled]));
    
    const enrolled: number[] = [];
    const unenrolled: number[] = [];

    this.workingCopyPatients().forEach(p => {
        const initial = initialStateMap.get(p.id);
        if (p.isEnrolled && !initial) enrolled.push(p.id);
        else if (!p.isEnrolled && initial) unenrolled.push(p.id);
    });
    
    let scope: EnrollmentScope;
    if (!this.activity().isRecurring || this.enrollmentType() === 'single') {
        scope = { type: 'this_event_only' };
    } else {
        if (this.seriesEndCondition() === 'no_end_date') {
            scope = { type: 'this_and_future', endCondition: { type: 'no_end_date' }};
        } else {
            scope = { type: 'this_and_future', endCondition: { type: 'by_count', count: this.seriesSessionCount() } };
        }
    }

    this.confirm.emit({ enrolled, unenrolled, scope });
  }

  onCancel() { this.close.emit(); }
}
