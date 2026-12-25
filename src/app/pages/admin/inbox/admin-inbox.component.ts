import { CommonModule } from '@angular/common';
import {
  ChangeDetectorRef,
  Component,
  computed,
  inject,
  OnDestroy,
  OnInit,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { Employee } from '../../../core/models';
import { AuthService } from '../../../core/services/auth.service';
import {
  ChatConversation,
  ChatMessage,
  ChatService,
} from '../../../core/services/chat.service';
import { EmployeeService } from '../../../core/services/employee.service';
import { WhatsAppService } from '../../../core/services/whatsapp.service';
import { extractApiError } from '../../../core/utils/api-error.utils';
import { formatMoney } from '../../../core/utils/salon-format.utils';
import { PageBreadcrumbComponent } from '../../../shared/components/common/page-breadcrumb/page-breadcrumb.component';
import { AlertComponent } from '../../../shared/components/ui/alert/alert.component';

type InboxFilter = 'ALL' | 'BOOKING' | 'ENQUIRY' | 'EMPLOYEE' | 'UNREAD';

@Component({
  selector: 'app-admin-inbox',
  imports: [CommonModule, FormsModule, PageBreadcrumbComponent, AlertComponent],
  templateUrl: './admin-inbox.component.html',
})
export class AdminInboxComponent implements OnInit, OnDestroy {
  readonly chatService = inject(ChatService);
  private readonly authService = inject(AuthService);
  private readonly employeeService = inject(EmployeeService);
  private readonly whatsAppService = inject(WhatsAppService);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly employees = signal<Employee[]>([]);
  readonly employeeSearch = signal<string>('');
  readonly filteredEmployees = computed(() => {
    const q = this.employeeSearch().trim().toLowerCase();
    const list = this.employees();
    if (!q) return list;
    return list.filter((e) =>
      `${e.fullName} ${e.email} ${e.specialization}`.toLowerCase().includes(q),
    );
  });

  readonly conversations = signal<ChatConversation[]>([]);
  readonly selectedConv = signal<ChatConversation | null>(null);
  readonly messages = signal<ChatMessage[]>([]);
  readonly activeFilter = signal<InboxFilter>('ALL');
  readonly searchTerm = signal<string>('');
  readonly replyText = signal<string>('');
  readonly loading = signal<boolean>(true);
  readonly sending = signal<boolean>(false);
  readonly noticeMsg = signal<string>('');
  readonly errorMsg = signal<string>('');
  readonly typingLabel = signal<string>('');

  readonly formatMoney = formatMoney;

  readonly filteredConversations = computed(() => {
    const filter = this.activeFilter();
    const q = this.searchTerm().trim().toLowerCase();
    return this.conversations().filter((c) => {
      if (filter === 'BOOKING' && c.type !== 'BOOKING') return false;
      if (filter === 'ENQUIRY' && c.type !== 'ENQUIRY') return false;
      if (filter === 'EMPLOYEE' && c.type !== 'EMPLOYEE') return false;
      if (filter === 'UNREAD' && c.unreadAdminCount <= 0) return false;
      if (!q) return true;
      return `${c.visitorName} ${c.visitorEmail ?? ''} ${c.visitorPhone ?? ''} ${c.bookingReference ?? ''} ${c.serviceName ?? ''} ${c.lastMessagePreview}`
        .toLowerCase()
        .includes(q);
    });
  });

  readonly unreadTotal = computed(() =>
    this.conversations().reduce((sum, c) => sum + c.unreadAdminCount, 0),
  );

  readonly quickReplies = [
    'Hi! Please send your 50% booking fee to confirm your appointment and reply with the confirmation code.',
    'Thank you for reaching out! We have open slots this week. Which service and preferred day work best for you?',
    'We received your deposit! Your slot is confirmed. See you at the studio.',
  ];

  private sub = new Subscription();
  private typingTimeout?: ReturnType<typeof setTimeout>;

  ngOnInit(): void {
    this.chatService.connectSocket(true);
    this.loadConversations();
    this.employeeService.getEmployees(false).subscribe({
      next: (list) => this.employees.set(list),
      error: () => {},
    });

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
          ev.senderRole === 'CUSTOMER'
        ) {
          this.typingLabel.set(`${ev.senderName || 'Client'} is typing...`);
          if (this.typingTimeout) clearTimeout(this.typingTimeout);
          this.typingTimeout = setTimeout(() => this.typingLabel.set(''), 2500);
        }
      }),
    );
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
    if (this.typingTimeout) clearTimeout(this.typingTimeout);
  }

  loadConversations(): void {
    this.loading.set(true);
    this.errorMsg.set('');
    this.chatService.getAllConversations().subscribe({
      next: (list) => {
        this.conversations.set(list);
        this.loading.set(false);
        if (!this.selectedConv() && list.length > 0) {
          this.selectConversation(list[0]);
        }
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMsg.set(extractApiError(err, 'Unable to load inbox conversations.'));
      },
    });
  }

  selectConversation(conv: ChatConversation): void {
    this.selectedConv.set(conv);
    this.messages.set([]);
    this.noticeMsg.set('');
    this.errorMsg.set('');
    this.chatService.subscribeConversation(conv.id);
    this.chatService.getMessages(conv.id, false).subscribe({
      next: (msgs) => {
        this.messages.set([...msgs]);
        this.cdr.markForCheck();
        this.cdr.detectChanges();
      },
      error: (err) => this.errorMsg.set(extractApiError(err, 'Could not load messages.')),
    });
    if (conv.unreadAdminCount > 0) {
      this.chatService.markReadByAdmin(conv.id).subscribe({
        next: (updated) => this.upsertConversation(updated),
        error: () => {},
      });
    }
  }

  sendReply(): void {
    const conv = this.selectedConv();
    const body = this.replyText().trim();
    if (!conv || !body) return;
    this.sending.set(true);
    this.errorMsg.set('');
    this.chatService
      .sendMessage(conv.id, body, { includeVisitorToken: false })
      .subscribe({
        next: (msg) => {
          this.sending.set(false);
          this.replyText.set('');
          this.appendUniqueMessage(msg);
        },
        error: (err) => {
          this.sending.set(false);
          this.errorMsg.set(extractApiError(err, 'Could not send reply.'));
        },
      });
  }

  applyQuickReply(text: string): void {
    this.replyText.set(text);
  }

  onTyping(): void {
    const conv = this.selectedConv();
    if (conv) {
      this.chatService.sendTyping(
        conv.id,
        'ADMIN',
        this.authService.currentUser()?.fullName || 'Studio Owner',
      );
    }
  }

  verifyDepositAndConfirm(): void {
    const conv = this.selectedConv();
    if (!conv || conv.type !== 'BOOKING') return;
    this.errorMsg.set('');
    this.chatService.markDepositPaid(conv.id).subscribe({
      next: (updated) => {
        this.upsertConversation(updated);
        this.selectedConv.set(updated);
        this.noticeMsg.set(`Deposit verified & ${updated.bookingReference} confirmed!`);
      },
      error: (err) => this.errorMsg.set(extractApiError(err, 'Could not verify deposit.')),
    });
  }

  startEmployeeChat(emp: Employee): void {
    this.errorMsg.set('');
    this.chatService.openEmployeeChat(emp.id).subscribe({
      next: (conv) => {
        this.upsertConversation(conv);
        this.activeFilter.set('EMPLOYEE');
        this.employeeSearch.set('');
        this.selectConversation(conv);
      },
      error: (err) => this.errorMsg.set(extractApiError(err, 'Could not start employee chat.')),
    });
  }

  sendReplyViaWhatsApp(): void {
    const conv = this.selectedConv();
    const text = this.replyText().trim() || conv?.lastMessagePreview?.trim();
    if (!conv?.visitorPhone || !text) {
      this.errorMsg.set('Enter a message first (and ensure the client has a phone number).');
      return;
    }
    this.errorMsg.set('');
    this.whatsAppService.sendMessage(conv.visitorPhone, text).subscribe({
      next: (res) => this.noticeMsg.set(res.message),
      error: (err) => this.errorMsg.set(extractApiError(err, 'Could not send WhatsApp message.')),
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
