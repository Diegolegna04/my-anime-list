import { Injectable, signal } from '@angular/core';

/** Pulsante facoltativo dentro il toast, per esempio "Annulla" dopo una rimozione */
export interface ToastAction {
  label: string;
  run: () => void;
}

export interface ToastMessage {
  /** Cambia a ogni show(): la barra del tempo riparte anche con due toast di fila */
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
  show: boolean;
  /** Quanto resta visibile, in ms (la barra del tempo dura uguale) */
  duration: number;
  action?: ToastAction;
}

const DURATION = 4000;
/** Con un'azione da fare (Annulla) serve più tempo per leggere e decidere */
const DURATION_WITH_ACTION = 7000;

@Injectable({
  providedIn: 'root',
})
export class ToastService {
  toast = signal<ToastMessage>({
    id: 0,
    message: '',
    type: 'info',
    show: false,
    duration: DURATION,
  });

  private timer: ReturnType<typeof setTimeout> | undefined;
  private nextId = 1;

  show(message: string, type: 'success' | 'error' | 'info', action?: ToastAction): void {
    clearTimeout(this.timer);
    const duration = action ? DURATION_WITH_ACTION : DURATION;
    this.toast.set({ id: this.nextId++, message, type, show: true, duration, action });
    this.timer = setTimeout(() => this.close(), duration);
  }

  /** Esegue l'azione del toast visibile e lo chiude */
  runAction(): void {
    const { action, show } = this.toast();
    if (!show || !action) return;
    this.close();
    action.run();
  }

  close(): void {
    clearTimeout(this.timer);
    this.toast.set({ ...this.toast(), show: false });
  }
}
