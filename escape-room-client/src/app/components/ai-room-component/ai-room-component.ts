import { Component, EventEmitter, Output, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';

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
  page = computed(() => this.sanitizer.bypassSecurityTrustHtml(
    `<style>body{margin:0;overflow:hidden}[data-note],[data-puzzle]{cursor:pointer}</style>` +
    `<style>${this.css()}</style>${this.html()}`));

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
      if (noteEl) this.note.emit(Number(noteEl.getAttribute('data-note')));
      if (target.closest('[data-puzzle]')) this.openPuzzle.emit();
    });
  }
}
