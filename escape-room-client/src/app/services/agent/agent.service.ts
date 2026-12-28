import { inject, Injectable, signal } from '@angular/core';
import { LogInService } from '../login/login.service';

export interface AgentReply {
  reply: string;
  actions: { type: string; target: string }[];
  status?: string;
  approval_id?: string;
  draft?: any;
}

@Injectable({ providedIn: 'root' })
export class AgentService {
  private logInService = inject(LogInService);
  private apiUrl = 'http://localhost:3000/api/agent';
  readonly highlightTarget = signal<string | null>(null);

  send(message: string, pageContext: any, history: { from: string; text: string }[], onStep: (text: string) => void) { // *** נוסף history, onStep ***
    return this.post('chat', { message, page_context: pageContext, history }, onStep);
  }

  confirm(approvalId: string, approved: boolean, feedback: string, onStep: (text: string) => void) { // ***
    return this.post('confirm', { approval_id: approvalId, approved, feedback }, onStep);
  }

  // *** שונה: קוראים את התשובה בהזרמה, שורה אחרי שורה (fetch מאפשר לקרוא תוך כדי קבלה) ***
  private async post(path: string, body: any, onStep: (text: string) => void): Promise<AgentReply> {
    const token = this.logInService.deatalseUser()?.token ?? '';
    const response = await fetch(`${this.apiUrl}/${path}/stream`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: token },
      body: JSON.stringify(body),
    });
    if (!response.ok || !response.body) throw new Error('Agent request failed');

    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = '';
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += value;
      const lines = buffer.split('\n');
      buffer = lines.pop()!; // שורה שעדיין לא הגיעה כולה
      for (const line of lines) {
        const event = JSON.parse(line);
        if (event.type === 'step') onStep(event.text);
        else if (event.type === 'result') {
          this.runActions(event.data.actions);
          return event.data;
        } else throw new Error(event.message);
      }
    }
    throw new Error('Agent stream ended without a result');
  }

  private runActions(actions: AgentReply['actions']) {
    for (const action of actions) {
      switch (action.type) {
        case 'highlight_element':
          this.highlightTarget.set(action.target);
          break;
      }
    }
  }
}