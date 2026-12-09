import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Header } from './header/header';
import { Footer } from './footer/footer';
import { Toast } from './components/toast/toast';
import { AuthService } from './services/auth.service';
import { AutoHideScrollbarService } from './services/auto-hide-scrollbar.service';

@Component({
  selector: 'app-root',
  standalone: true,
  templateUrl: './app.html',
  styleUrls: ['./app.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [RouterOutlet, Header, Footer, Toast],
})
export class App implements OnInit {
  constructor(
    private authService: AuthService,
    private autoHideScrollbar: AutoHideScrollbarService,
  ) {
    if (localStorage.getItem('accessoEffettuato')) {
      this.authService.validateSession();
    }
  }

  ngOnInit(): void {
    this.autoHideScrollbar.init();
  }

  /**
   * Skip link: porta focus e scorrimento al contenuto. Un href="#main" da solo
   * con <base href="/"> porterebbe a "/#main", cioè alla home.
   */
  skipToMain(event: Event): void {
    event.preventDefault();
    // Il Tab successivo parte dal primo elemento del contenuto, dopo l'header
    document.getElementById('main')?.focus();
  }
}
