import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  NgZone,
  OnDestroy,
  Output,
  inject,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { scrollBehavior } from '../../services/shared/motion';
import { startPetalField } from '../../services/shared/hype/petal-field';

/** L'entrata del banner si vede solo alla prima apertura della home, non a ogni ritorno */
let introPlayed = false;

@Component({
  selector: 'app-hero-section',
  standalone: true,
  templateUrl: './hero-section.html',
  styleUrls: ['./hero-section.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [RouterLink],
})
export class HeroSection implements AfterViewInit, OnDestroy {
  @Input() currentSeason: string | undefined;
  @Output() topAnimeClick = new EventEmitter<void>();

  readonly playIntro = !introPlayed;

  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  private zone = inject(NgZone);
  private stopPetals: (() => void) | null = null;

  constructor() {
    introPlayed = true;
  }

  // Branch animazioni: pochi petali e stelle che scendono piano
  ngAfterViewInit(): void {
    const banner = this.host.nativeElement.querySelector<HTMLElement>('.hero-section');
    if (!banner) return;
    this.stopPetals = this.zone.runOutsideAngular(() => startPetalField(banner));
  }

  ngOnDestroy(): void {
    this.stopPetals?.();
  }

  /** Porta alla classifica, la prima sezione sotto il banner */
  onTopAnimeClick(): void {
    document
      .getElementById('top-anime')
      ?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
    this.topAnimeClick.emit();
  }
}
