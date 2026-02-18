
import { Component, ChangeDetectionStrategy, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Occurrence, CardRecurrenceConfig, AvailabilityStatus } from '../enrollment-side-panel/enrollment-side-panel.component';

@Component({
  selector: 'app-appointment-card',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
<div class="occ-card" 
      [class.is-focused]="isFocused()"
      [class.is-loading]="isLoading()" 
      [class.is-full]="status() === 'full'"
      [class.is-available]="status() === 'available'"
      [class.is-enrolled]="status() === 'enrolled'"
      (click)="onRequestCheckAvailability()">
  
  <div class="occ-main-info">
    <div class="occ-time">{{ occurrence().start | date:'HH:mm' }} - {{ occurrence().end | date:'HH:mm' }}</div>
    <div class="occ-act-name">{{ activityName() }}</div>
    
    @if (status() === 'idle') {
      <div class="hover-hint">Voir la disponibilité</div>
    }
    
    @if (status() === 'full') {
      <span class="full-label">Complet</span>
      <span class="full-sub-label">Essayez un autre créneau</span>
    }
  </div>

  @if (status() === 'available') {
    <div class="recurrence-form-container" (click)="$event.stopPropagation()">
      <!-- Choix Type -->
      <div class="toggle-row">
        <button class="toggle-option" [class.active]="config().type === 'single'" (click)="updateConfig({type: 'single'})">
          <span class="radio-circle"></span>
          1 seule séance
        </button>
        <button class="toggle-option" [class.active]="config().type === 'series'" (click)="updateConfig({type: 'series'})">
          <span class="radio-circle"></span>
          Plusieurs séances
        </button>
      </div>

      <!-- Sous-options Série -->
      @if (config().type === 'series') {
        <div class="series-details">
          
          <!-- Ligne Compteur + Date -->
          <div class="count-selector-row" [class.is-disabled]="config().endCondition === 'no_end_date'">
            <div class="hw-stepper" [class.disabled]="config().endCondition === 'no_end_date'">
              <button class="stepper-btn" (click)="adjustCount(-1)" [disabled]="config().endCondition === 'no_end_date'" aria-label="diminuer le nombre de séances">-</button>
              <span class="stepper-val">{{ config().count }}</span>
              <button class="stepper-btn" (click)="adjustCount(1)" [disabled]="config().endCondition === 'no_end_date'" aria-label="augmenter le nombre de séances">+</button>
            </div>
            
            <span class="label-text">séances</span>
            
            <div class="hw-date-input-wrapper">
              <input type="date" class="hw-date-input" 
                [value]="config().endDate" 
                (input)="onDateChange($event)" 
                [disabled]="config().endCondition === 'no_end_date'"
                aria-label="date de fin de la récurrence">
            </div>
          </div>

          <!-- Case à cocher Pas de date de fin -->
          <div class="no-end-row">
            <label class="checkbox-label">
              <input type="checkbox" 
                     [checked]="config().endCondition === 'no_end_date'" 
                     (change)="toggleNoEndDate($event)">
              Pas de date de fin
            </label>
          </div>

        </div>
      }
      
      <div class="actions-row">
          <button class="hw-btn hw-btn-outline" (click)="onCancelClick()">Annuler</button>
          <button class="hw-btn hw-btn-primary" (click)="onEnrollClick()">Inscrire</button>
      </div>
    </div>
  }

  @if (status() === 'loading') {
    <div class="loader-overlay">
      <div class="spinner-sm"></div>
      <span class="loader-text">Vérification de la disponibilité...</span>
    </div>
  }

  @if (status() === 'enrolled') {
    <div class="enrollment-success-container">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" class="success-icon"><path fill-rule="evenodd" d="M8 15A7 7 0 1 0 8 1a7 7 0 0 0 0 14Zm3.84-8.78a.75.75 0 0 0-1.08-1.04l-3.04 3.04-1.46-1.46a.75.75 0 0 0-1.06 1.06l2 2a.75.75 0 0 0 1.06 0l3.6-3.6Z" clip-rule="evenodd" /></svg>
        <p class="success-text">{{ confirmationMessage() }}</p>
    </div>
  }
</div>
  `,
  styles: [`
    :host { display: contents; }
    .occ-card { 
      background: white; border: 1px solid var(--border-color); border-radius: 8px; 
      padding: 0.75rem 1rem; cursor: pointer; transition: all 0.2s; 
      position: relative; overflow: hidden; display: flex; flex-direction: column;
      box-sizing: border-box;
    }
    .occ-card::before { 
      content: ''; position: absolute; left: calc(-1rem - 5.5px); top: 18px; 
      width: 9px; height: 9px; border-radius: 50%; background: white; 
      border: 2px solid var(--border-color); transform: translateY(-50%); transition: all 0.2s; 
    }
    .occ-card:hover { border-color: var(--indigo-deep); background: #fcfcff; transform: translateY(-2px); box-shadow: 0 4px 10px rgba(0,0,0,0.05); }
    .occ-card:hover::before { border-color: var(--indigo-deep); }
    .occ-card.is-available { border-color: var(--indigo-deep); background: #fdfdff; cursor: default; }
    .occ-card.is-full { opacity: 0.7; background: #f8fafc; cursor: not-allowed; border-color: var(--border-color); }
    .occ-card.is-full:hover { transform: none; box-shadow: none; }
    .occ-card.is-full::before { border-color: var(--border-color); }
    
    .occ-card.is-loading {
      min-height: 58px;
    }
    .occ-card.is-enrolled {
      border-color: var(--success-text);
      background-color: var(--success-bg);
      cursor: default;
    }
    .occ-card.is-enrolled:hover { transform: none; box-shadow: none; }

    /* FOCUSED STATE - Pops out above overlay */
    .occ-card.is-focused {
      z-index: 50;
      position: relative;
      border-color: var(--indigo-deep);
      box-shadow: 0 8px 30px rgba(0,0,0,0.12);
      transform: scale(1.01); /* Reduced scale slightly to avoid overflow */
    }

    .occ-main-info { display: flex; flex-direction: column; gap: 2px; }
    .occ-time { font-weight: 700; font-size: 0.9rem; color: var(--text-primary); }
    .occ-act-name { font-size: 12px; color: var(--text-secondary); font-weight: 500; }
    .hover-hint { font-size: 11px; color: var(--indigo-deep); font-weight: 600; opacity: 0; transition: opacity 0.2s; margin-top: 4px; }
    .occ-card:hover:not(.is-loading):not(.is-available):not(.is-full):not(.is-enrolled) .hover-hint { opacity: 1; }
    .full-label { font-size: 11px; font-weight: 700; color: var(--error-text); margin-top: 4px; }
    .full-sub-label { font-size: 11px; color: var(--text-secondary); margin-top: 2px; }

    .recurrence-form-container { 
      margin-top: 1rem; padding-top: 1rem; border-top: 1px solid var(--border-color); 
      animation: expandForm 0.3s ease-out; display: flex; flex-direction: column; gap: 1rem; 
    }
    @keyframes expandForm { from { opacity: 0; transform: translateY(-5px); } to { opacity: 1; transform: translateY(0); } }

    .toggle-row { display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; }
    .toggle-option { 
      height: 40px; display: flex; align-items: center; justify-content: center; gap: 0.65rem; padding: 0 0.5rem;
      border: 1px solid var(--border-color); border-radius: 8px; background: white;
      font-size: 12px; font-weight: 500; color: var(--text-secondary); cursor: pointer; transition: 0.2s;
    }
    .toggle-option.active { border-color: var(--indigo-deep); background: var(--indigo-soft); color: var(--indigo-deep); font-weight: 500; /* No Bold */ }
    .radio-circle { width: 16px; height: 16px; border: 2px solid #b8c1d1; border-radius: 50%; position: relative; flex-shrink: 0; transition: border-color 0.2s; }
    .toggle-option.active .radio-circle { border-color: var(--indigo-deep); }
    .toggle-option.active .radio-circle::after { content: ''; position: absolute; inset: 3px; background: var(--indigo-deep); border-radius: 50%; }

    .series-details { display: flex; flex-direction: column; gap: 0.5rem; animation: slideUp 0.3s ease-out; }
    @keyframes slideUp { from { opacity: 0; transform: translateY(5px); } to { opacity: 1; transform: translateY(0); } }

    /* New styles for rearranged layout */
    .count-selector-row { display: flex; align-items: center; gap: 0.75rem; margin-top: 0.5rem; transition: opacity 0.2s; }
    .count-selector-row.is-disabled { opacity: 0.4; pointer-events: none; filter: grayscale(1); }

    .hw-stepper { display: flex; align-items: center; border: 1px solid var(--border-color); border-radius: 6px; overflow: hidden; height: 32px; background: white; flex-shrink: 0; }
    .hw-stepper.disabled { background: #f3f4f6; }
    .stepper-btn { width: 32px; height: 100%; border: none; background: #f8fafc; color: var(--indigo-deep); font-size: 1.25rem; line-height: 1; font-weight: 400; cursor: pointer; transition: background-color 0.2s; }
    .stepper-btn:hover { background: var(--indigo-soft); }
    .stepper-btn:disabled { cursor: not-allowed; color: var(--text-placeholder); background: #f3f4f6; }
    
    .stepper-val { min-width: 32px; text-align: center; font-weight: 700; font-size: 13px; color: var(--text-primary); padding: 0 4px; border-left: 1px solid var(--border-color); border-right: 1px solid var(--border-color); }
    
    .label-text { font-size: 12px; color: var(--text-secondary); white-space: nowrap; flex-shrink: 0; }
    
    .hw-date-input-wrapper { flex: 1; min-width: 0; }
    .hw-date-input { 
      width: 100%; height: 32px; 
      border: 1px solid var(--border-color); border-radius: 6px; 
      background: var(--app-bg); padding: 0 0.5rem; 
      font-size: 12px; outline: none;
      box-sizing: border-box;
      color: var(--text-primary);
    }
    .hw-date-input:focus { border-color: var(--indigo-deep); background: white; }
    .hw-date-input:disabled { background: #f3f4f6; color: var(--text-placeholder); border-color: var(--border-color); cursor: not-allowed; }
    
    /* Hide the native calendar icon */
    .hw-date-input::-webkit-calendar-picker-indicator {
      display: none;
      -webkit-appearance: none;
    }

    .no-end-row { display: flex; align-items: center; margin-top: 0.5rem; }
    .checkbox-label { display: flex; align-items: center; gap: 0.5rem; font-size: 12px; color: var(--text-secondary); cursor: pointer; user-select: none; }
    .checkbox-label input { accent-color: var(--indigo-deep); width: 14px; height: 14px; margin: 0; cursor: pointer; }

    .loader-overlay { position: absolute; inset: 0; background: rgba(255,255,255,0.7); display: flex; align-items: center; justify-content: center; z-index: 5; flex-direction: column; gap: 0.75rem; }
    .loader-text { font-size: 12px; font-weight: 500; color: var(--text-secondary); }
    .spinner-sm { width: 20px; height: 20px; border: 2px solid var(--indigo-soft); border-top-color: var(--indigo-deep); border-radius: 50%; animation: spin 0.8s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }

    .enrollment-success-container { margin-top: 1rem; padding-top: 1rem; border-top: 1px solid var(--border-color); display: flex; align-items: center; gap: 0.75rem; animation: expandForm 0.3s ease-out; }
    .success-icon { width: 20px; height: 20px; color: var(--success-text); flex-shrink: 0; }
    .success-text { font-size: 13px; font-weight: 500; color: var(--text-primary); margin: 0; line-height: 1.4; }

    .actions-row { display: flex; gap: 0.5rem; margin-top: 0.5rem; }
    .hw-btn { flex: 1; display: inline-flex; align-items: center; justify-content: center; height: 36px; padding: 0 0.875rem; font-size: 12px; font-weight: 500; border-radius: 6px; border: 1px solid transparent; cursor: pointer; transition: all 0.2s; white-space: nowrap; }
    .hw-btn-primary { background-color: var(--indigo-deep); color: white; border-color: var(--indigo-deep); font-weight: 600; }
    .hw-btn-primary:hover { filter: brightness(1.1); }
    .hw-btn-outline { background-color: white; color: var(--text-primary); border-color: var(--border-color); }
    .hw-btn-outline:hover { background-color: var(--app-bg); }
  `]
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
