import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  Output,
  inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { playMotion } from '../../../services/shared/motion';
import { burst } from '../../../services/shared/hype/burst';

export type RatingSize = 'small' | 'medium' | 'large';
export type RatingColor = 'default' | 'gold' | 'red' | 'blue' | 'purple';

@Component({
  selector: 'app-star-rating',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './star-rating.html',
  styleUrls: ['./star-rating.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StarRating {
  @Input() rating = 0;
  @Input() maxRating = 10;
  @Input() readonly = false;
  @Input() disabled = false;
  @Input() size: RatingSize = 'medium';
  @Input() color: RatingColor = 'gold';
  @Input() showLabel = true;
  @Input() showHalfStars = false;
  @Input() allowClear = true;
  @Input() customLabels: string[] = [];

  @Output() ratingChanged = new EventEmitter<number>();
  @Output() ratingHovered = new EventEmitter<number>();

  // Stato interno per hover
  hoveredRating = 0;

  private host = inject<ElementRef<HTMLElement>>(ElementRef);

  /**
   * Genera array di stelle da visualizzare
   */
  get stars(): number[] {
    return Array.from({ length: this.maxRating }, (_, i) => i + 1);
  }

  /**
   * Ottiene il rating da visualizzare (hover o effettivo)
   */
  get displayRating(): number {
    return this.hoveredRating > 0 ? this.hoveredRating : this.rating;
  }

  /**
   * Determina lo stato di una stella specifica
   */
  getStarState(starNumber: number): 'empty' | 'half' | 'full' {
    const rating = this.displayRating;

    if (starNumber <= rating) {
      return 'full';
    }

    if (this.showHalfStars && starNumber - 0.5 === rating) {
      return 'half';
    }

    return 'empty';
  }

  /**
   * Gestisce il click su una stella
   */
  onStarClick(starNumber: number): void {
    if (this.readonly || this.disabled) {
      return;
    }

    // Se clicco sulla stessa stella e allowClear è true, azzera
    if (this.allowClear && starNumber === this.rating) {
      this.rating = 0;
      this.ratingChanged.emit(0);
      return;
    }

    this.rating = starNumber;
    this.ratingChanged.emit(starNumber);
    this.igniteStars(starNumber);
  }

  /** Le stelle fino al voto scelto si accendono in sequenza, una ogni 30 ms */
  private igniteStars(upTo: number): void {
    const icons = this.host.nativeElement.querySelectorAll('.star-icon');
    icons.forEach((icon, index) => {
      if (index >= upTo) return;
      // Nessun keyframe finale: l'animazione torna da sola alla scala dell'hover
      playMotion(
        icon,
        [
          { transform: 'scale(0.8)', opacity: 0.35, offset: 0 },
          { transform: 'scale(1.3)', opacity: 1, offset: 0.45 },
        ],
        { duration: 300, delay: index * 30 },
      );
    });
    // Branch animazioni: il voto pieno accende un piccolo scoppio di scintille
    const lastStar = icons[upTo - 1];
    if (lastStar && upTo === this.maxRating) {
      burst(lastStar, { kind: 'sparks', count: 14, spread: 46, delay: upTo * 30 });
    }
  }

  /**
   * Gestisce l'hover su una stella
   */
  onStarHover(starNumber: number): void {
    if (this.readonly || this.disabled) {
      return;
    }

    this.hoveredRating = starNumber;
    this.ratingHovered.emit(starNumber);
  }

  /**
   * Gestisce l'uscita dall'hover
   */
  onStarLeave(): void {
    if (this.readonly || this.disabled) {
      return;
    }

    this.hoveredRating = 0;
    this.ratingHovered.emit(0);
  }

  /**
   * Ottiene la classe CSS per una stella
   */
  getStarClass(starNumber: number): string {
    const state = this.getStarState(starNumber);
    const classes = ['rating-star', `star-${state}`, `size-${this.size}`, `color-${this.color}`];

    if (this.readonly) {
      classes.push('readonly');
    }

    if (this.disabled) {
      classes.push('disabled');
    }

    if (this.hoveredRating > 0 && starNumber <= this.hoveredRating) {
      classes.push('hovered');
    }

    return classes.join(' ');
  }

  /**
   * Ottiene il testo del label basato sul rating
   */
  get ratingLabel(): string {
    const rating = this.displayRating;

    // Usa custom labels se forniti
    if (this.customLabels.length > 0 && rating > 0 && rating <= this.customLabels.length) {
      return this.customLabels[rating - 1];
    }

    // Labels predefinite
    const defaultLabels: Record<number, string> = {
      1: 'Pessimo',
      2: 'Molto Male',
      3: 'Male',
      4: 'Insufficiente',
      5: 'Mediocre',
      6: 'Sufficiente',
      7: 'Discreto',
      8: 'Buono',
      9: 'Ottimo',
      10: 'Capolavoro',
    };

    return defaultLabels[rating] || 'Non valutato';
  }

  /**
   * Ottiene la classe CSS per il label
   */
  get labelClass(): string {
    const rating = this.displayRating;

    if (rating >= 8) return 'label-excellent';
    if (rating >= 6) return 'label-good';
    if (rating >= 4) return 'label-average';
    if (rating > 0) return 'label-poor';

    return 'label-none';
  }

  /**
   * Calcola la percentuale del rating
   */
  get ratingPercentage(): number {
    return (this.rating / this.maxRating) * 100;
  }

  /**
   * Verifica se è interattivo
   */
  get isInteractive(): boolean {
    return !this.readonly && !this.disabled;
  }

  /**
   * TrackBy function per ottimizzare ngFor
   */
  trackByStar(index: number, star: number): number {
    return star;
  }

  /**
   * Ottiene il titolo per accessibilità
   */
  getStarTitle(starNumber: number): string {
    if (this.readonly) {
      return `${starNumber} di ${this.maxRating}`;
    }
    return `Vota ${starNumber} ${starNumber === 1 ? 'stella' : 'stelle'}`;
  }

  /**
   * Gestisce la navigazione da tastiera
   */
  /**
   * Una sola stella nel giro del Tab (la votata, o la prima): le altre si
   * raggiungono con le frecce, come in ogni gruppo di radio.
   */
  get tabStop(): number {
    return this.rating > 0 ? Math.min(Math.ceil(this.rating), this.maxRating) : 1;
  }

  /** Dopo una freccia il focus segue la stella scelta */
  private focusStar(event: KeyboardEvent, starNumber: number): void {
    const group = (event.currentTarget as HTMLElement | null)?.parentElement;
    group?.querySelectorAll<HTMLElement>('button')[starNumber - 1]?.focus();
  }

  onKeyDown(event: KeyboardEvent, starNumber: number): void {
    if (this.readonly || this.disabled) {
      return;
    }

    switch (event.key) {
      case 'Enter':
      case ' ':
        event.preventDefault();
        this.onStarClick(starNumber);
        break;
      case 'ArrowRight':
      case 'ArrowUp':
        event.preventDefault();
        if (starNumber < this.maxRating) {
          this.onStarClick(starNumber + 1);
          this.focusStar(event, starNumber + 1);
        }
        break;
      case 'ArrowLeft':
      case 'ArrowDown':
        event.preventDefault();
        if (starNumber > 1) {
          this.onStarClick(starNumber - 1);
          this.focusStar(event, starNumber - 1);
        }
        break;
      case 'Home':
        event.preventDefault();
        this.onStarClick(1);
        this.focusStar(event, 1);
        break;
      case 'End':
        event.preventDefault();
        this.onStarClick(this.maxRating);
        this.focusStar(event, this.maxRating);
        break;
      case 'Delete':
      case 'Backspace':
        if (this.allowClear) {
          event.preventDefault();
          this.rating = 0;
          this.ratingChanged.emit(0);
        }
        break;
    }
  }
}
