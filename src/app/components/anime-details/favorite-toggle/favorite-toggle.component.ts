import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  ViewChild,
} from '@angular/core';
import { playMotion } from '../../../services/shared/motion';

@Component({
  selector: 'app-favorite-toggle',
  standalone: true,
  imports: [],
  templateUrl: './favorite-toggle.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./favorite-toggle.component.css'],
})
export class FavoriteToggleComponent implements OnChanges {
  @Input() isFavorite = false;
  @Input() canFavorite = true;

  @Output() favoriteToggled = new EventEmitter<void>();

  @ViewChild('heart') private heart?: ElementRef<HTMLElement>;
  @ViewChild('ring') private ring?: ElementRef<HTMLElement>;

  /** Il cuore fa il "pop" solo se è stato il clic a renderlo preferito, non al caricamento */
  private popOnActivate = false;

  ngOnChanges(changes: SimpleChanges): void {
    const change = changes['isFavorite'];
    if (!change || change.firstChange) return;
    if (change.currentValue && this.popOnActivate) {
      this.pop();
    }
    this.popOnActivate = false;
  }

  onToggle(): void {
    if (this.canFavorite) {
      this.popOnActivate = !this.isFavorite;
      this.favoriteToggled.emit();
    }
  }

  private pop(): void {
    playMotion(
      this.heart?.nativeElement,
      [
        { transform: 'scale(1)' },
        { transform: 'scale(1.25)', offset: 0.4 },
        { transform: 'scale(1)' },
      ],
      { duration: 380 },
    );
    playMotion(
      this.ring?.nativeElement,
      [
        { transform: 'scale(0.6)', opacity: 0.8 },
        { transform: 'scale(1.9)', opacity: 0 },
      ],
      { duration: 450 },
    );
  }
}
