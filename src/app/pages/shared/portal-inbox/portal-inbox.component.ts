import { CommonModule } from '@angular/common';
import {
  Component,
  computed,
  inject,
  OnDestroy,
  OnInit,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import {
  ChatConversation,
  ChatMessage,
  ChatService,
} from '../../../core/services/chat.service';
import { extractApiError } from '../../../core/utils/api-error.utils';
import { formatMoney } from '../../../core/utils/salon-format.utils';
import { PageBreadcrumbComponent } from '../../../shared/components/common/page-breadcrumb/page-breadcrumb.component';
import { AlertComponent } from '../../../shared/components/ui/alert/alert.component';

@Component({
  selector: 'app-portal-inbox',
  imports: [CommonModule, FormsModule, PageBreadcrumbComponent, AlertComponent],
  templateUrl: './portal-inbox.component.html',
})
export class PortalInboxComponent implements OnInit, OnDestroy {
  readonly chatService = inject(ChatService);
  private readonly authService = inject(AuthService);

  readonly user = this.authService.currentUser;
  readonly isEmployee = computed(() => this.user()?.role === 'EMPLOYEE');
  readonly pageTitle = computed(() =>
    this.isEmployee() ? 'Team & Client Messages' : 'My Messages & Booking Fees',
  );

  readonly conversations = signal<ChatConversation[]>([]);
  readonly selectedConv = signal<ChatConversation | null>(null);
  readonly messages = signal<ChatMessage[]>([]);
  readonly searchTerm = signal<string>('');
  readonly replyText = signal<string>('');
  readonly loading = signal<boolean>(true);
  readonly sending = signal<boolean>(false);
  readonly errorMsg = signal<string>('');
  readonly formatMoney = formatMoney;

  readonly filteredConversations = computed(() => {
    const q = this.searchTerm().trim().toLowerCase();
    if (!q) return this.conversations();
    return this.conversations().filter((c) =>
      `${c.visitorName} ${c.bookingReference ?? ''} ${c.serviceName ?? ''} ${c.lastMessagePreview} ${c.type}`
        .toLowerCase()
        .includes(q),
    );
  });

  private sub = new Subscription();

  ngOnInit(): void {
    this.chatService.connectSocket(false);
    this.loadConversations();

    this.sub.add(
      this.chatService.events$.subscribe((ev) => {
        if (ev.event === 'MESSAGE' && ev.message && ev.conversation) {
          this.upsertConversation(ev.conversation);
          if (this.selectedConv()?.id === ev.conversationId) {
            this.appendUniqueMessage(ev.message);
            this.selectedConv.set(ev.conversation);
          }
        } else if (ev.event === 'CONVERSATION_UPDATED' && ev.conversation) {
          this.upsertConversation(ev.conversation);
          if (this.selectedConv()?.id === ev.conversationId) {
            this.selectedConv.set(ev.conversation);
          }
        }
      }),
    );
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
  }

  loadConversations(): void {
    this.loading.set(true);
    this.errorMsg.set('');
    this.chatService.getPortalConversations().subscribe({
      next: (list) => {
        this.conversations.set(list);
        this.loading.set(false);
        if (!this.selectedConv() && list.length > 0) {
          this.selectConversation(list[0]);
        }
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMsg.set(extractApiError(err, 'Unable to load messages.'));
      },
    });
  }

  selectConversation(conv: ChatConversation): void {
    this.selectedConv.set(conv);
    this.errorMsg.set('');
    this.chatService.subscribeConversation(conv.id);
    this.chatService.getMessages(conv.id, false).subscribe({
      next: (msgs) => this.messages.set(msgs),
      error: (err) => this.errorMsg.set(extractApiError(err, 'Could not load messages.')),
    });
  }

  sendReply(): void {
    const conv = this.selectedConv();
    const body = this.replyText().trim();
    if (!conv || !body) return;
    this.sending.set(true);
    this.errorMsg.set('');
    this.chatService
      .sendMessage(conv.id, body, {
        senderName: this.user()?.fullName,
        includeVisitorToken: false,
      })
      .subscribe({
        next: (msg) => {
          this.sending.set(false);
          this.replyText.set('');
          this.appendUniqueMessage(msg);
        },
        error: (err) => {
          this.sending.set(false);
          this.errorMsg.set(extractApiError(err, 'Could not send message.'));
        },
      });
  }

  isMine(msg: ChatMessage): boolean {
    const myRole = this.user()?.role;
    return Boolean(myRole && msg.senderRole === myRole);
  }

  private upsertConversation(conv: ChatConversation): void {
    this.conversations.update((curr) => {
      const rest = curr.filter((c) => c.id !== conv.id);
      return [conv, ...rest].sort((a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt));
    });
  }

  private appendUniqueMessage(msg: ChatMessage): void {
    this.messages.update((curr) =>
      curr.some((m) => m.id === msg.id) ? curr : [...curr, msg],
    );
  }
}
