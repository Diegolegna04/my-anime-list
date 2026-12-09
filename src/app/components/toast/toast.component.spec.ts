import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ToastComponent } from './toast.component';
import { ToastService } from '../../services/toast.service';

describe('ToastComponent', () => {
  let fixture: ComponentFixture<ToastComponent>;
  let service: ToastService;
  const el = () => fixture.nativeElement as HTMLElement;

  beforeEach(async () => {
    vi.useFakeTimers();
    await TestBed.configureTestingModule({
      imports: [ToastComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ToastComponent);
    service = TestBed.inject(ToastService);
    fixture.detectChanges();
  });

  afterEach(() => vi.useRealTimers());

  it('si chiude da solo dopo 4 secondi', async () => {
    service.show('Salvato', 'success');
    fixture.detectChanges();
    expect(el().querySelector('.toast-container')?.classList).toContain('show');

    await vi.advanceTimersByTimeAsync(4000);
    fixture.detectChanges();
    expect(el().querySelector('.toast-container')?.classList).not.toContain('show');
  });

  it('con due toast di fila la barra del tempo riparte da capo', () => {
    service.show('Primo', 'success');
    fixture.detectChanges();
    const firstBar = el().querySelector('.toast-progress');

    service.show('Secondo', 'info');
    fixture.detectChanges();
    const secondBar = el().querySelector('.toast-progress');

    // Un elemento nuovo: l'animazione CSS ricomincia
    expect(secondBar).not.toBe(firstBar);
    expect(secondBar?.classList).toContain('animate');
    expect(el().querySelectorAll('.toast-progress').length).toBe(1);
  });

  it('con "Annulla" resta più a lungo e il pulsante esegue l\'azione e chiude', async () => {
    const run = vi.fn();
    service.show('Rimosso dalla tua lista', 'success', { label: 'Annulla', run });
    fixture.detectChanges();

    const bar = el().querySelector<HTMLElement>('.toast-progress');
    expect(bar?.style.animationDuration).toBe('7000ms');

    await vi.advanceTimersByTimeAsync(4000);
    fixture.detectChanges();
    expect(service.toast().show).toBe(true);

    const action = el().querySelector<HTMLButtonElement>('.toast-action');
    expect(action?.textContent?.trim()).toBe('Annulla');
    action?.click();
    fixture.detectChanges();

    expect(run).toHaveBeenCalledTimes(1);
    expect(service.toast().show).toBe(false);
  });

  it("l'azione non parte due volte e non parte da un toast già chiuso", () => {
    const run = vi.fn();
    service.show('Progresso azzerato', 'info', { label: 'Annulla', run });
    service.runAction();
    service.runAction();
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('senza azione non mostra il pulsante', () => {
    service.show('Voto salvato', 'success');
    fixture.detectChanges();
    expect(el().querySelector('.toast-action')).toBeNull();
  });
});
