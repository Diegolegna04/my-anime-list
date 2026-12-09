import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'app-favorite-toggle',
  standalone: true,
  imports: [],
  templateUrl: './favorite-toggle.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./favorite-toggle.component.css'],
})
export class FavoriteToggleComponent {
  @Input() isFavorite = false;
  @Input() canFavorite = true;

  @Output() favoriteToggled = new EventEmitter<void>();

  onToggle(): void {
    if (this.canFavorite) {
      this.favoriteToggled.emit();
    }
  }
}
