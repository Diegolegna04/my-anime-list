import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { HeaderComponent } from './header/header.component';
import { FooterComponent } from './footer/footer.component';
import { ToastComponent } from './components/toast/toast.component';
import { AuthService } from './services/auth.service';
import { AutoHideScrollbarService } from './services/auto-hide-scrollbar.service';

@Component({
  selector: 'app-root',
  standalone: true,
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [RouterOutlet, HeaderComponent, FooterComponent, ToastComponent],
})
export class AppComponent implements OnInit {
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
