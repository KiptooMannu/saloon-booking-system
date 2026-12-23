import { CommonModule } from '@angular/common';
import {
  Component,
  effect,
  inject,
  OnDestroy,
  OnInit,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import {
  ChatConversation,
  ChatMessage,
  ChatService,
} from '../../../core/services/chat.service';
import { extractApiError } from '../../../core/utils/api-error.utils';
import {
  formatMoney,
  getActiveDepositPercent,
} from '../../../core/utils/salon-format.utils';

@Component({
  selector: 'app-chat-widget',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './chat-widget.component.html',
})
export class ChatWidgetComponent implements OnInit, OnDestroy {
  readonly chatService = inject(ChatService);

  readonly activeTab = signal<'ENQUIRY' | 'BOOKING'>('ENQUIRY');
  readonly conversations = signal<ChatConversation[]>([]);
  readonly selectedConv = signal<ChatConversation | null>(null);
  readonly messages = signal<ChatMessage[]>([]);
  readonly loading = signal<boolean>(false);
  readonly sending = signal<boolean>(false);
  readonly errorMsg = signal<string>('');
  readonly typingLabel = signal<string>('');

  // New enquiry form
  readonly visitorName = signal<string>('');
  readonly visitorEmail = signal<string>('');
  readonly visitorPhone = signal<string>('');
  readonly initialMessage = signal<string>('');

  // Booking lookup
  readonly bookingRefInput = signal<string>('');

  // Active thread reply
  readonly replyText = signal<string>('');

  readonly formatMoney = formatMoney;
  readonly depositPercent = () => getActiveDepositPercent();

  private sub = new Subscription();
  private typingTimeout?: ReturnType<typeof setTimeout>;
  private pollTimer?: ReturnType<typeof setInterval>;

  constructor() {
    effect(() => {
      const ref = this.chatService.requestedBookingRef();
      const open = this.chatService.widgetOpen();
      if (open && ref) {
        this.activeTab.set('BOOKING');
        this.bookingRefInput.set(ref);
        this.chatService.requestedBookingRef.set('');
        this.openBookingByReference(ref);
      }
    });
  }

  ngOnInit(): void {
    this.chatService.connectSocket(false);
    this.loadMyConversations();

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
        } else if (
          ev.event === 'TYPING' &&
          ev.conversationId === this.selectedConv()?.id &&
          ev.senderRole === 'ADMIN'
        ) {
          this.typingLabel.set('Studio Owner is typing...');
          if (this.typingTimeout) clearTimeout(this.typingTimeout);
          this.typingTimeout = setTimeout(() => this.typingLabel.set(''), 2500);
        }
      }),
    );

    // Lightweight fallback refresh when WS is disconnected
    this.pollTimer = setInterval(() => {
      const conv = this.selectedConv();
      if (this.chatService.widgetOpen() && conv && !this.chatService.wsConnected()) {
        this.loadMessages(conv.id);
      }
    }, 8000);
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
    if (this.typingTimeout) clearTimeout(this.typingTimeout);
    if (this.pollTimer) clearInterval(this.pollTimer);
  }

  toggleOpen(): void {
    if (this.chatService.widgetOpen()) {
      this.chatService.closeWidget();
    } else {
      this.chatService.openWidgetForBooking();
      this.loadMyConversations();
    }
  }

  selectConversation(conv: ChatConversation): void {
    this.errorMsg.set('');
    this.selectedConv.set(conv);
    this.chatService.subscribeConversation(conv.id);
    this.loadMessages(conv.id);
  }

  backToList(): void {
    this.selectedConv.set(null);
    this.messages.set([]);
    this.errorMsg.set('');
  }

  startEnquiry(): void {
    const name = this.visitorName().trim();
    const message = this.initialMessage().trim();
    if (!name || !message) {
      this.errorMsg.set('Please enter your name and question.');
      return;
    }
    this.sending.set(true);
    this.errorMsg.set('');
    this.chatService
      .startEnquiry({
        visitorName: name,
        visitorEmail: this.visitorEmail().trim() || undefined,
        visitorPhone: this.visitorPhone().trim() || undefined,
        message,
      })
      .subscribe({
        next: (conv) => {
          this.sending.set(false);
          this.initialMessage.set('');
          this.upsertConversation(conv);
          this.selectConversation(conv);
        },
        error: (err) => {
          this.sending.set(false);
          this.errorMsg.set(extractApiError(err, 'Could not start chat.'));
        },
      });
  }

  openBookingByReference(explicitRef?: string): void {
    const ref = (explicitRef ?? this.bookingRefInput()).trim();
    if (!ref) {
      this.errorMsg.set('Please enter your booking reference (e.g. SF-...).');
      return;
    }
    this.loading.set(true);
    this.errorMsg.set('');
    this.chatService.openBookingChat(ref).subscribe({
      next: (conv) => {
        this.loading.set(false);
        this.upsertConversation(conv);
        this.selectConversation(conv);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMsg.set(extractApiError(err, 'Booking reference not found.'));
      },
    });
  }

  sendReply(): void {
    const conv = this.selectedConv();
    const body = this.replyText().trim();
    if (!conv || !body) return;
    this.sending.set(true);
    this.errorMsg.set('');
    this.chatService
      .sendMessage(conv.id, body, { senderName: conv.visitorName })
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

  onTyping(): void {
    const conv = this.selectedConv();
    if (conv) {
      this.chatService.sendTyping(conv.id, 'CUSTOMER', conv.visitorName);
    }
  }

  private loadMyConversations(): void {
    this.chatService.getMyConversations().subscribe({
      next: (list) => this.conversations.set(list),
      error: () => {},
    });
  }

  private loadMessages(conversationId: string): void {
    this.loading.set(true);
    this.chatService.getMessages(conversationId, true).subscribe({
      next: (msgs) => {
        this.messages.set(msgs);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMsg.set(extractApiError(err, 'Could not load messages.'));
      },
    });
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
