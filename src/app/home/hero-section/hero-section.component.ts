import { Component, EventEmitter, Input, Output, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { scrollBehavior } from '../../services/shared/motion';

/** L'entrata del banner si vede solo alla prima apertura della home, non a ogni ritorno */
let introPlayed = false;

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

  readonly playIntro = !introPlayed;

  constructor() {
    introPlayed = true;
  }

  /** Porta alla classifica, la prima sezione sotto il banner */
  onTopAnimeClick(): void {
    document
      .getElementById('top-anime')
      ?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
    this.topAnimeClick.emit();
  }
}
