/**
 * Types et interfaces pour le composant enrollment-modal
 */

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
