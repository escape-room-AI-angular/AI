import { Component, effect, ElementRef, inject, signal, untracked, viewChild } /* *** נוסף effect, ElementRef, untracked, viewChild *** */ from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { AgentReply, AgentService } from '../../services/agent/agent.service';
import { LogInService } from '../../services/login/login.service';
import { Rooms } from '../../services/rooms/rooms';
import { roomPage } from '../ai-room-component/room-page'; // ***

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
  step = signal(''); // *** נוסף: מה הסוכן עושה עכשיו ***
  messages = signal<{ from: string; text: string }[]>([]);
  approvalId = signal<string | null>(null);
  // פרטי החדר שמחכה לאישור, והציור שלו
  draft = signal<any>(null);
  preview = signal<SafeHtml | null>(null);

  // *** נוסף: כשהסוכן בוחר חפץ, מאירים אותו ***
  private list = viewChild<ElementRef<HTMLElement>>('list'); // ***

  private session = 0; // *** גדל בכל פעם שהמשתמש מתחלף ***

  constructor() {
    // *** נוסף: כשמשתמש יוצא או נכנס משתמש אחר, הצ'אט מתנקה ***
    effect(() => {
      this.loginService.deatalseUser();
      untracked(() => this.clear());
    });
    // *** נוסף: קופצים להודעה האחרונה ***
    effect(() => {
      this.messages();
      this.busy();
      this.step(); // ***
      const el = this.list()?.nativeElement;
      if (el) setTimeout(() => (el.scrollTop = el.scrollHeight));
    });
    effect(() => {
      const id = this.agent.highlightTarget();
      if (id) setTimeout(() => {
        this.highlight(id);
        this.agent.highlightTarget.set(null); // *** איפוס, כדי שאותו שם בחדר הבא יואר גם הוא ***
      });
    });
  }

  // *** נוסף: החפצים בחדר שהסוכן בנה נמצאים בתוך iframe ***
  private aiObjects() {
    const frame = document.querySelector<HTMLIFrameElement>('app-ai-room-component iframe');
    return Array.from(frame?.contentDocument?.querySelectorAll<HTMLElement>('[data-note]') ?? []);
  }

  private highlight(id: string) {
    // *** שונה: טיפול גם בחדר שהסוכן בנה ***
    const inAiRoom = id.startsWith('hit-ai-');
    const el = inAiRoom
      ? this.aiObjects().find(o => 'hit-ai-' + o.getAttribute('data-note') === id)
      : document.querySelector<HTMLElement>('.' + id);
    if (!el) return;
    this.open.set(false); // *** הצ'אט נסגר, כדי שלא יסתיר את החפץ המואר ***
    this.rooms.spotlightRooms.add(this.rooms.roomNumber());
    if (inAiRoom) {
      // *** מזיזים את הפנס אל החפץ, כדי שיראו אותו בחושך ***
      const stage = document.querySelector<HTMLElement>('.stage');
      const box = el.getBoundingClientRect();
      stage?.style.setProperty('--mx', box.left + box.width / 2 + 'px');
      stage?.style.setProperty('--my', box.top + box.height / 2 + 'px');
    } else {
      el.style.zIndex = '5'; // מעל שכבת החושך
    }
    el.animate(
      [{ boxShadow: '0 0 0 0 transparent' }, { boxShadow: '0 0 25px 12px #ffd54a' }, { boxShadow: '0 0 0 0 transparent' }],
      { duration: 1200, iterations: 5 },
    ).onfinish = () => { if (!inAiRoom) el.style.zIndex = ''; };
  }

  // *** נוסף: ניקוי הצ'אט ***
  private clear() {
    this.session++;
    this.open.set(false);
    this.busy.set(false);
    this.step.set(''); // ***
    this.messages.set([]);
    this.approvalId.set(null);
    this.showDraft(null);
  }

  toggle() {
    this.open.update(v => !v);
  }

  send(text: string) {
    // *** שונה: נוסף this.busy() כדי לא לשלוח פעמיים ***
    if (!text.trim() || this.busy()) return;
    const history = this.messages().slice(-6); // *** נוסף: ההודעות הקודמות בצ'אט ***
    this.add('אני', text);
    // *** נוסף ***
    // כשחדר מחכה לאישור, כל טקסט חופשי הוא בקשת תיקון שלו
    if (this.draft() && this.approvalId()) {
      this.approve(false, text);
      return;
    }
    this.handle(this.agent.send(text, this.pageContext(), history, this.stepUpdater())); // ***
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
    this.handle(this.agent.confirm(id, approved, feedback, this.stepUpdater()), () => { // ***
      this.approvalId.set(id);
      this.showDraft(draft);
    });
  }

  // *** שונה: נוסף onError ***
  private async handle(request: Promise<AgentReply>, onError?: () => void) {
    this.busy.set(true);
    const session = this.session; // ***
    try {
      const res = await request;
      if (session !== this.session) return; // *** המשתמש התחלף: התשובה לא מוצגת ***
      this.add('סוכן', res.reply);
      this.approvalId.set(res.approval_id ?? null);
      this.showDraft((res as { draft?: any }).draft ?? null);
    } catch {
      if (session !== this.session) return; // ***
      this.add('סוכן', 'לא הצלחתי, נסו שוב.');
      onError?.(); // *** נוסף ***
    }
    this.busy.set(false);
    this.step.set(''); // ***
  }

  // *** נוסף: עדכון שמגיע אחרי שהמשתמש התחלף לא מוצג ***
  private stepUpdater() {
    const session = this.session;
    return (text: string) => {
      if (session === this.session) this.step.set(text);
    };
  }

  private showDraft(draft: any) {
    this.draft.set(draft);
    // sandbox ב-iframe חוסם כל קוד שרץ, ולכן מותר להציג את העיצוב כמו שהוא
    this.preview.set(draft
      ? this.sanitizer.bypassSecurityTrustHtml(roomPage(draft.html, draft.css)) // *** עם אותו רקע כמו במשחק ***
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
      // *** נוסף: גם החפצים מהחדר שהסוכן בנה ***
      visible_ids: [...visible, ...this.aiObjects().map(el => 'hit-ai-' + el.getAttribute('data-note'))],
    };
  }
}
