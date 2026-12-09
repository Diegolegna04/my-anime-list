import { Component, OnDestroy, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './reset-password.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './reset-password.component.css',
})
export class ResetPasswordComponent implements OnInit, OnDestroy {
  token: string | null = null;
  tokenMissing = false;

  password = '';
  confirmPassword = '';
  passwordType = 'password';

  isLoading = false;
  success = false;
  errorMessage = '';

  /** Ritorno automatico al login: si annulla se l'utente va altrove prima */
  private redirectTimer?: ReturnType<typeof setTimeout>;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService,
    private toastService: ToastService,
  ) {}

  ngOnDestroy(): void {
    clearTimeout(this.redirectTimer);
  }

  ngOnInit(): void {
    this.token = this.route.snapshot.queryParamMap.get('token');
    this.tokenMissing = !this.token;
  }

  togglePasswordVisibility(): void {
    this.passwordType = this.passwordType === 'password' ? 'text' : 'password';
  }

  get passwordsMismatch(): boolean {
    return this.confirmPassword.length > 0 && this.password !== this.confirmPassword;
  }

  onSubmit(): void {
    if (!this.token || this.passwordsMismatch || !this.password) return;

    this.isLoading = true;
    this.errorMessage = '';

    this.authService.resetPassword(this.token, this.password).subscribe({
      next: () => {
        this.isLoading = false;
        this.success = true;
        this.toastService.show('Password reimpostata con successo!', 'success');
        this.redirectTimer = setTimeout(() => this.router.navigate(['/register-login']), 2000);
      },
      error: (err: any) => {
        this.isLoading = false;
        this.errorMessage =
          err?.error?.error || 'Il link non è valido o è scaduto. Richiedine uno nuovo.';
      },
    });
  }
}
