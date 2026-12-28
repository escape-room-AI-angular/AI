import { Component, EventEmitter, Output, computed, inject, input, signal } from '@angular/core'; // ***
import { DomSanitizer } from '@angular/platform-browser';
import { roomPage } from './room-page'; // ***

// מציג חדר שהסוכן בנה, ומחבר את הלחיצות בתוכו למשחק
@Component({
  selector: 'app-ai-room-component',
  styleUrl: './ai-room-component.css',
  templateUrl: './ai-room-component.html',
})
export class AiRoomComponent {
  private sanitizer = inject(DomSanitizer);
  html = input('');
  css = input('');
  @Output() note = new EventEmitter<number>();
  @Output() openPuzzle = new EventEmitter<void>();

  // sandbox בלי allow-scripts: שום קוד שבא מהחדר לא רץ
  page = computed(() => this.sanitizer.bypassSecurityTrustHtml(roomPage(this.html(), this.css()))); // ***

  // *** נוסף: חלונית הפתק, וכפתור חידה רק בחדר ישן שאין בו חפץ לחידה ***
  notes = input<string[]>([]);
  opened = signal<{ title: string; text: string } | null>(null);
  hasPuzzle = computed(() => this.html().includes('data-puzzle'));

  connect(frame: HTMLIFrameElement) {
    // הפנס ממשיך לעקוב אחרי העכבר גם כשהוא מעל החדר
    frame.contentDocument?.addEventListener('pointermove', event => {
      const stage = frame.closest<HTMLElement>('.stage');
      stage?.style.setProperty('--mx', event.clientX + 'px');
      stage?.style.setProperty('--my', event.clientY + 'px');
    });
    frame.contentDocument?.addEventListener('click', event => {
      event.preventDefault();
      const target = event.target as Element;
      const noteEl = target.closest('[data-note]');
      if (noteEl) {
        const i = Number(noteEl.getAttribute('data-note'));
        this.note.emit(i);
        const text = this.notes()[i]; // ***
        if (text) this.opened.set({ title: noteEl.getAttribute('aria-label') ?? 'פתק', text }); // ***
      }
      if (target.closest('[data-puzzle]')) this.openPuzzle.emit();
    });
  }
}
