import type { MockedObject } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { LoginRegisterComponent } from './login-register.component';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';

describe('LoginRegisterComponent', () => {
  let component: LoginRegisterComponent;
  let auth: Pick<MockedObject<AuthService>, 'login' | 'register' | 'resendVerification'>;
  let toast: Pick<MockedObject<ToastService>, 'show'>;

  beforeEach(() => {
    auth = {
      login: vi.fn().mockName('AuthService.login'),
      register: vi.fn().mockName('AuthService.register'),
      resendVerification: vi.fn().mockName('AuthService.resendVerification'),
    };
    toast = {
      show: vi.fn().mockName('ToastService.show'),
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: auth },
        { provide: ToastService, useValue: toast },
      ],
    });
    component = TestBed.createComponent(LoginRegisterComponent).componentInstance;
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  });

  it('il login chiama AuthService.login con i valori del form', () => {
    auth.login.mockReturnValue(of({ username: 'mario' }));
    component.loginData = { email: 'mario@example.com', password: 'segreta', rememberMe: true };

    component.onLogin();

    expect(auth.login).toHaveBeenCalledTimes(1);

    expect(auth.login).toHaveBeenCalledWith('mario@example.com', 'segreta', true);
    expect(toast.show).toHaveBeenCalledWith(
      'Accesso effettuato con successo! Benvenuto.',
      'success',
    );
    expect(component.accessoEffettuato).toBe(true);
    expect(component.isLoading).toBe(false);
  });

  it('il login fallito per credenziali errate mostra il messaggio di errore', () => {
    auth.login.mockReturnValue(throwError(() => ({ status: 401 })));

    component.onLogin();

    expect(toast.show).toHaveBeenCalledWith(
      'Credenziali non valide. Controlla email e password.',
      'error',
    );
    expect(component.isLoading).toBe(false);
    expect(component.accessoEffettuato).toBe(false);
  });

  it('il login fallito mostra il messaggio del server per 429', () => {
    auth.login.mockReturnValue(
      throwError(() => ({ status: 429, error: { error: 'Troppi tentativi' } })),
    );

    component.onLogin();

    expect(toast.show).toHaveBeenCalledWith('Troppi tentativi', 'error');
  });

  it('email non verificata propone il reinvio', () => {
    auth.login.mockReturnValue(
      throwError(() => ({ status: 403, error: { code: 'EMAIL_NOT_VERIFIED' } })),
    );

    component.onLogin();

    expect(component.showResendVerification).toBe(true);
  });

  it('la registrazione chiama AuthService.register con i valori del form', () => {
    auth.register.mockReturnValue(of({ message: 'ok' }));
    component.registerData = { username: 'mario', email: 'mario@example.com', password: 'segreta' };

    component.onRegister();

    expect(auth.register).toHaveBeenCalledTimes(1);

    expect(auth.register).toHaveBeenCalledWith('mario', 'mario@example.com', 'segreta');
    expect(toast.show).toHaveBeenCalledWith(
      "Registrazione completata! Controlla la tua email per verificare l'account.",
      'success',
    );
  });

  it('la registrazione fallita mostra il messaggio del server', () => {
    auth.register.mockReturnValue(
      throwError(() => ({ status: 409, error: { error: 'Nome utente già in uso' } })),
    );
    component.registerData = { username: 'mario', email: 'mario@example.com', password: 'segreta' };

    component.onRegister();

    expect(toast.show).toHaveBeenCalledWith('Nome utente già in uso', 'error');
    expect(component.isLoading).toBe(false);
  });

  it('la registrazione con password troppo corta non chiama il servizio', () => {
    component.registerData = { username: 'mario', email: 'mario@example.com', password: '123' };

    component.onRegister();

    expect(auth.register).not.toHaveBeenCalled();
    expect(toast.show).toHaveBeenCalledWith('La password deve avere almeno 6 caratteri.', 'error');
  });
});
