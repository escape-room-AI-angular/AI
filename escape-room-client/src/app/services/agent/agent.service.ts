import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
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
  private http = inject(HttpClient);
  private logInService = inject(LogInService);
  private apiUrl = 'http://localhost:3000/api/agent';
  readonly highlightTarget = signal<string | null>(null);

  send(message: string, pageContext: any) {
    return this.post('chat', { message, page_context: pageContext });
  }

  confirm(approvalId: string, approved: boolean, feedback = '') {
    return this.post('confirm', { approval_id: approvalId, approved, feedback });
  }

  private async post(path: string, body: any) {
    const token = this.logInService.deatalseUser()?.token ?? '';
    const res = await firstValueFrom(
      this.http.post<AgentReply>(`${this.apiUrl}/${path}`, body, { headers: { Authorization: token } }));
    this.runActions(res.actions);
    return res;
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