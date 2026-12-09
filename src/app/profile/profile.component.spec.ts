import type { MockedObject } from 'vitest';
import { InteractivityChecker } from '@angular/cdk/a11y';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { ProfileComponent } from './profile.component';
import { ToastService } from '../services/toast.service';

describe('ProfileComponent - saveSettings', () => {
  let component: ProfileComponent;
  let fixture: ComponentFixture<ProfileComponent>;
  let httpMock: HttpTestingController;
  let toast: Pick<MockedObject<ToastService>, 'show'>;

  beforeEach(async () => {
    toast = {
      show: vi.fn().mockName('ToastService.show'),
    };

    await TestBed.configureTestingModule({
      imports: [ProfileComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(withXhr()),
        provideHttpClientTesting(),
        { provide: ToastService, useValue: toast },
      ],
    }).compileComponents();

    // Niente detectChanges: ngOnInit non parte, testiamo solo saveSettings
    fixture = TestBed.createComponent(ProfileComponent);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('manda la nuova password in chiaro insieme alla password attuale', async () => {
    component.settingsData.currentPassword = 'vecchia-password';
    component.settingsData.newPassword = 'nuova-password';
    component.settingsData.confirmPassword = 'nuova-password';

    const saving = component.saveSettings();
    const req = httpMock.expectOne('/api/user/update');

    expect(req.request.method).toBe('PUT');
    expect(req.request.body.password).toBe('nuova-password');
    expect(req.request.body.currentPassword).toBe('vecchia-password');

    req.flush({ username: 'diego' });
    await saving;
    expect(toast.show).toHaveBeenCalledWith('Impostazioni aggiornate con successo!', 'success');
  });

  it('non chiama il backend se manca la password attuale', async () => {
    component.settingsData.newPassword = 'nuova-password';
    component.settingsData.confirmPassword = 'nuova-password';

    await component.saveSettings();

    httpMock.expectNone('/api/user/update');
    expect(toast.show).toHaveBeenCalledWith(
      'Inserisci la password attuale per confermare.',
      'error',
    );
  });

  it('mostra un errore chiaro se la password attuale è sbagliata (403)', async () => {
    component.settingsData.currentPassword = 'sbagliata';
    component.settingsData.newPassword = 'nuova-password';
    component.settingsData.confirmPassword = 'nuova-password';

    const saving = component.saveSettings();
    httpMock
      .expectOne('/api/user/update')
      .flush({ error: 'Password attuale errata' }, { status: 403, statusText: 'Forbidden' });
    await saving;

    expect(toast.show).toHaveBeenCalledWith('Password attuale errata.', 'error');
  });

  describe('cambio email', () => {
    beforeEach(() => {
      component.email = 'vecchia@example.com';
      component.settingsData.email = 'nuova@example.com';
    });

    it('manda la nuova email insieme alla password attuale', async () => {
      component.settingsData.currentPassword = 'password-attuale';

      const saving = component.saveSettings();
      const req = httpMock.expectOne('/api/user/update');
      expect(req.request.body.email).toBe('nuova@example.com');
      expect(req.request.body.currentPassword).toBe('password-attuale');
      expect(req.request.body.password).toBeUndefined();

      req.flush({ username: 'diego', email: 'nuova@example.com' });
      await saving;
      expect(component.email).toBe('nuova@example.com');
      expect(toast.show).toHaveBeenCalledWith(
        'Impostazioni aggiornate. Ti abbiamo mandato un link per confermare la nuova email.',
        'success',
      );
    });

    it('non chiama il backend senza la password attuale', async () => {
      await component.saveSettings();

      httpMock.expectNone('/api/user/update');
      expect(toast.show).toHaveBeenCalledWith(
        'Inserisci la password attuale per confermare.',
        'error',
      );
    });

    it("l'email uguale a quella attuale non viene mandata", async () => {
      component.settingsData.email = ' vecchia@example.com ';
      await component.saveSettings();

      httpMock.expectNone('/api/user/update');
      expect(toast.show).toHaveBeenCalledWith('Nessuna modifica da salvare.', 'info');
    });
  });

  describe('modifiche non salvate', () => {
    it('senza modifiche Esc chiude subito', () => {
      component.openSettings();
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      expect(component.showOverlay).toBe(false);
    });

    it('con modifiche Esc chiede conferma e tiene i dati', () => {
      component.openSettings();
      component.settingsData.newPassword = 'non-salvata';

      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));

      expect(component.showOverlay).toBe(true);
      expect(component.confirmDiscard).toBe(true);
      expect(component.settingsData.newPassword).toBe('non-salvata');
    });

    it('un secondo Esc torna alla modifica', () => {
      component.openSettings();
      component.settingsData.username = 'altro-nome';
      component.requestClose();

      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));

      expect(component.confirmDiscard).toBe(false);
      expect(component.showOverlay).toBe(true);
      expect(component.settingsData.username).toBe('altro-nome');
    });

    it('"Scarta modifiche" chiude e ripristina i dati salvati', () => {
      component.username = 'diego';
      component.email = 'diego@example.com';
      component.openSettings();
      component.settingsData.username = 'altro-nome';
      component.settingsData.email = 'altra@example.com';
      component.requestClose();

      component.discardChanges();

      expect(component.showOverlay).toBe(false);
      expect(component.confirmDiscard).toBe(false);
      expect(component.settingsData.username).toBe('diego');
      expect(component.settingsData.email).toBe('diego@example.com');
    });

    it("anche un'immagine scelta e non salvata chiede conferma", () => {
      component.openOverlay();
      component.pendingProfileImage = 'data:image/jpeg;base64,xxx';
      component.requestClose();
      expect(component.confirmDiscard).toBe(true);
      expect(component.showOverlay).toBe(true);
    });
  });

  it('Esc premuto dentro un campo delle impostazioni chiude il dialog', async () => {
    fixture.detectChanges();
    httpMock.expectOne('/api/user-anime/genre-stats').flush({ counted: 0, missing: 0, genres: [] });
    httpMock.expectOne('/api/user-anime/stats').flush({});
    httpMock.expectOne('/api/user-anime/evidenza').flush([]);
    await fixture.whenStable();

    component.openSettings();
    fixture.detectChanges();

    const input: HTMLInputElement = fixture.nativeElement.querySelector('#settings-password');
    expect(input).not.toBeNull();
    input.focus();
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();

    expect(component.showOverlay).toBe(false);
    expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeNull();
    // Pannello amici della pagina: non interessa qui
    httpMock.match('/api/friends').forEach((req) => req.flush([]));
  });

  it('Esc a dialog chiuso non tocca i dati', () => {
    const close = vi.spyOn(component, 'closeOverlay').mockReturnValue(undefined);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(close).not.toHaveBeenCalled();
  });

  describe('togliere la foto profilo', () => {
    it('manda profileImage vuoto e torna all avatar predefinito', async () => {
      component.profileImage = 'data:image/jpeg;base64,vecchia';
      const removing = component.removeProfileImage();
      const req = httpMock.expectOne('/api/user/update');
      expect(req.request.body).toEqual({ profileImage: '' });
      req.flush({ username: 'diego', email: 'diego@example.com', profileImage: null });
      await removing;

      expect(component.profileImage).toBe('pfp-no-bg.webp');
      expect(toast.show).toHaveBeenCalledWith('Foto profilo rimossa.', 'success');
    });

    it('con un errore lascia la foto com era', async () => {
      component.profileImage = 'data:image/jpeg;base64,vecchia';
      const removing = component.removeProfileImage();
      httpMock.expectOne('/api/user/update').flush({}, { status: 500, statusText: 'Server Error' });
      await removing;

      expect(component.profileImage).toBe('data:image/jpeg;base64,vecchia');
      expect(toast.show).toHaveBeenCalledWith('Impossibile rimuovere la foto. Riprova.', 'error');
    });
  });

  describe('eliminare l account', () => {
    beforeEach(() => {
      component.openSettings();
      component.openDeleteAccount();
    });

    it('senza password non chiama il backend', async () => {
      await component.deleteAccount();
      httpMock.expectNone('/api/user/delete');
      expect(toast.show).toHaveBeenCalledWith(
        'Inserisci la password attuale per confermare.',
        'error',
      );
    });

    it('con la password elimina e avvisa', async () => {
      component.deletePassword = 'segreta1';
      const deleting = component.deleteAccount();
      const req = httpMock.expectOne('/api/user/delete');
      expect(req.request.body).toEqual({ currentPassword: 'segreta1' });
      req.flush({ message: 'Account eliminato' });
      await deleting;

      expect(toast.show).toHaveBeenCalledWith(
        'Account eliminato. Ci dispiace vederti andare via.',
        'success',
      );
      expect(component.showOverlay).toBe(false);
    });

    it('con la password sbagliata resta aperto e lo dice', async () => {
      component.deletePassword = 'sbagliata';
      const deleting = component.deleteAccount();
      httpMock
        .expectOne('/api/user/delete')
        .flush({ error: 'Password attuale errata' }, { status: 403, statusText: 'Forbidden' });
      await deleting;

      expect(toast.show).toHaveBeenCalledWith('Password attuale errata.', 'error');
      expect(component.showDeleteAccount).toBe(true);
      expect(component.showOverlay).toBe(true);
    });

    it('Esc chiude prima il pannello di eliminazione, poi il dialog', () => {
      component.deletePassword = 'scritta-a-meta';
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      expect(component.showDeleteAccount).toBe(false);
      expect(component.deletePassword).toBe('');
      expect(component.showOverlay).toBe(true);

      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      expect(component.showOverlay).toBe(false);
    });
  });

  it('aprendo le impostazioni il focus entra nel dialog', async () => {
    fixture.detectChanges();
    httpMock.expectOne('/api/user-anime/genre-stats').flush({ counted: 0, missing: 0, genres: [] });
    httpMock.expectOne('/api/user-anime/stats').flush({});
    httpMock.expectOne('/api/user-anime/evidenza').flush([]);
    await fixture.whenStable();

    // jsdom non calcola il layout: per la CDK ogni elemento ha dimensione zero,
    // quindi è "invisibile" e cdkTrapFocus non troverebbe nulla da mettere a fuoco.
    vi.spyOn(TestBed.inject(InteractivityChecker), 'isVisible').mockReturnValue(true);
    component.openSettings();
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve));

    expect(document.activeElement?.id).toBe('settings-username');
    httpMock
      .match('/api/friends')
      .forEach((req) => req.flush({ friends: [], incoming: [], outgoing: [] }));
  });
});

describe('ProfileComponent - generi preferiti', () => {
  let component: ProfileComponent;
  let fixture: ComponentFixture<ProfileComponent>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProfileComponent],
      providers: [provideRouter([]), provideHttpClient(withXhr()), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(ProfileComponent);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('carica i generi dal backend', () => {
    component.loadGenreStats();
    expect(component.genreStatsState).toBe('loading');

    const req = httpMock.expectOne('/api/user-anime/genre-stats');
    expect(req.request.withCredentials).toBe(true);
    const stats = {
      counted: 2,
      missing: 0,
      genres: [{ malId: 1, name: 'Action', count: 2, percent: 100, avgRating: 8 }],
    };
    req.flush(stats);

    expect(component.genreStatsState).toBe('ready');
    expect(component.genreStats).toEqual(stats);
  });

  it('se il backend non risponde segna solo i generi come errore', () => {
    vi.spyOn(console, 'error').mockReturnValue(undefined);
    component.loadGenreStats();

    httpMock
      .expectOne('/api/user-anime/genre-stats')
      .flush({ error: 'x' }, { status: 503, statusText: 'Service Unavailable' });

    expect(component.genreStatsState).toBe('error');
    expect(component.genreStats).toBeNull();
  });
});

describe('ProfileComponent - riordino delle in evidenza da tastiera', () => {
  let component: ProfileComponent;
  let httpMock: HttpTestingController;
  let toast: Pick<MockedObject<ToastService>, 'show'>;

  const anime = (id: number) => ({ mal_id: id, animeId: id, title: `Anime ${id}` });

  beforeEach(async () => {
    toast = { show: vi.fn() };
    await TestBed.configureTestingModule({
      imports: [ProfileComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(withXhr()),
        provideHttpClientTesting(),
        { provide: ToastService, useValue: toast },
      ],
    }).compileComponents();

    component = TestBed.createComponent(ProfileComponent).componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
    component.inEvidenza = [anime(1), anime(2), anime(3)];
  });

  afterEach(() => httpMock.verify());

  it('"Sposta dopo" salva il nuovo ordine e lo annuncia', async () => {
    const click = new MouseEvent('click', { bubbles: true });
    const stop = vi.spyOn(click, 'stopPropagation');
    const done = component.moveEvidenza(0, 1, click);

    // Il clic non deve arrivare alla card (che aprirebbe la scheda)
    expect(stop).toHaveBeenCalled();
    const req = httpMock.expectOne('/api/user-anime/evidenza/order');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ animeIds: [2, 1, 3] });
    req.flush({});
    await done;

    expect(component.inEvidenza.map((a) => a.mal_id)).toEqual([2, 1, 3]);
    expect(component.evidenzaAnnouncement).toContain('posizione 2 di 3');
  });

  it('se il server rifiuta rimette com era e lo dice', async () => {
    const done = component.moveEvidenza(2, 1);
    httpMock
      .expectOne('/api/user-anime/evidenza/order')
      .flush('no', { status: 500, statusText: 'Server Error' });
    await done;

    expect(component.inEvidenza.map((a) => a.mal_id)).toEqual([1, 2, 3]);
    expect(toast.show).toHaveBeenCalledWith(expect.stringContaining('ordine'), 'error');
  });

  it('oltre i bordi non fa nulla', async () => {
    await component.moveEvidenza(0, -1);
    await component.moveEvidenza(2, 3);
    httpMock.expectNone('/api/user-anime/evidenza/order');
    expect(component.inEvidenza.map((a) => a.mal_id)).toEqual([1, 2, 3]);
  });
});
