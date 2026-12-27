import { Component, effect, inject, signal } /* *** נוסף effect *** */ from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { AgentReply, AgentService } from '../../services/agent/agent.service';
import { LogInService } from '../../services/login/login.service';
import { Rooms } from '../../services/rooms/rooms';

@Component({
  selector: 'app-chat-component',
  styleUrl: './chat-component.css',
  templateUrl: './chat-component.html',
})
export class ChatComponent {
  private agent = inject(AgentService);
  private rooms = inject(Rooms);
  private sanitizer = inject(DomSanitizer);
  loginService = inject(LogInService);

  open = signal(false);
  busy = signal(false);
  messages = signal<{ from: string; text: string }[]>([]);
  approvalId = signal<string | null>(null);
  // פרטי החדר שמחכה לאישור, והציור שלו
  draft = signal<any>(null);
  preview = signal<SafeHtml | null>(null);

  // *** נוסף: כשהסוכן בוחר חפץ, מאירים אותו ***
  constructor() {
    effect(() => {
      const id = this.agent.highlightTarget();
      if (id) setTimeout(() => this.highlight(id));
    });
  }

  private highlight(id: string) {
    const el = document.querySelector<HTMLElement>('.' + id);
    if (!el) return;
    this.rooms.spotlightRooms.add(this.rooms.roomNumber());
    el.style.zIndex = '5'; // מעל שכבת החושך
    el.animate(
      [{ boxShadow: '0 0 0 0 transparent' }, { boxShadow: '0 0 25px 12px #ffd54a' }, { boxShadow: '0 0 0 0 transparent' }],
      { duration: 1200, iterations: 5 },
    ).onfinish = () => (el.style.zIndex = '');
  }

  toggle() {
    this.open.update(v => !v);
  }

  send(text: string) {
    // *** שונה: נוסף this.busy() כדי לא לשלוח פעמיים ***
    if (!text.trim() || this.busy()) return;
    this.add('אני', text);
    // *** נוסף ***
    // כשחדר מחכה לאישור, כל טקסט חופשי הוא בקשת תיקון שלו
    if (this.draft() && this.approvalId()) {
      this.approve(false, text);
      return;
    }
    this.handle(this.agent.send(text, this.pageContext()));
  }

  approve(approved: boolean, feedback = '') {
    const id = this.approvalId();
    if (!id) return;
    // *** שונה מכאן עד סוף הפונקציה ***
    // *** נוסף: הארה פעם אחת בכל חדר ***
    if (approved && !this.draft() && this.rooms.spotlightRooms.has(this.rooms.roomNumber())) {
      this.add('סוכן', 'כבר הארתי לך חפץ בחדר הזה.');
      approved = false;
    }
    const draft = this.draft();
    this.approvalId.set(null);
    this.showDraft(null);
    // אם הבקשה נכשלה, מחזירים את החדר כדי שאפשר יהיה לנסות שוב
    this.handle(this.agent.confirm(id, approved, feedback), () => {
      this.approvalId.set(id);
      this.showDraft(draft);
    });
  }

  // *** שונה: נוסף onError ***
  private async handle(request: Promise<AgentReply>, onError?: () => void) {
    this.busy.set(true);
    try {
      const res = await request;
      this.add('סוכן', res.reply);
      this.approvalId.set(res.approval_id ?? null);
      this.showDraft((res as { draft?: any }).draft ?? null);
    } catch {
      this.add('סוכן', 'לא הצלחתי, נסו שוב.');
      onError?.(); // *** נוסף ***
    }
    this.busy.set(false);
  }

  private showDraft(draft: any) {
    this.draft.set(draft);
    // sandbox ב-iframe חוסם כל קוד שרץ, ולכן מותר להציג את העיצוב כמו שהוא
    this.preview.set(draft
      ? this.sanitizer.bypassSecurityTrustHtml(`<style>${draft.css}</style>${draft.html}`)
      : null);
  }

  private add(from: string, text: string) {
    this.messages.update(list => [...list, { from, text }]);
  }

  private pageContext() {
    const visible = Array.from(document.querySelectorAll('.hit'))
      .map(el => Array.from(el.classList).find(c => c.startsWith('hit-')));
    return {
      room_number: this.rooms.roomNumber(),
      notes: this.rooms.shownNotes(),
      hints: this.rooms.shownHints(),
      visible_ids: visible,
    };
  }
}
