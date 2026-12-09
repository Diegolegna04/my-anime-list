import { Component, EventEmitter, Input, Output, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-hero-section',
  standalone: true,
  templateUrl: './hero-section.component.html',
  styleUrls: ['./hero-section.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [RouterLink],
})
export class HeroSectionComponent {
  @Input() currentSeason: string | undefined;
  @Output() topAnimeClick = new EventEmitter<void>();

  /** Porta alla classifica, la prima sezione sotto il banner */
  onTopAnimeClick(): void {
    document.getElementById('top-anime')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    this.topAnimeClick.emit();
  }
}
