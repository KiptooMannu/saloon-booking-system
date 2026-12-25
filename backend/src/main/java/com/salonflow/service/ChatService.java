package com.salonflow.service;

import com.salonflow.dto.ApiDtos.*;
import com.salonflow.entity.*;
import com.salonflow.exception.ApiException;
import com.salonflow.repository.*;
import com.salonflow.security.CurrentUserPrincipal;
import com.salonflow.security.SecurityContextHelper;
import com.salonflow.websocket.ChatWebSocketHandler;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ChatService {

    private final ChatConversationRepository conversationRepository;
    private final ChatMessageRepository messageRepository;
    private final AppointmentRepository appointmentRepository;
    private final EmployeeRepository employeeRepository;
    private final CustomerRepository customerRepository;
    private final BusinessSettingsRepository settingsRepository;
    private final AuditLogRepository auditLogRepository;
    private final SecurityContextHelper securityContextHelper;
    private final ChatWebSocketHandler webSocketHandler;
    private final OpenWaService openWaService;
    private final TelegramAlertService telegramAlertService;

    public ChatService(
        ChatConversationRepository conversationRepository,
        ChatMessageRepository messageRepository,
        AppointmentRepository appointmentRepository,
        EmployeeRepository employeeRepository,
        CustomerRepository customerRepository,
        BusinessSettingsRepository settingsRepository,
        AuditLogRepository auditLogRepository,
        SecurityContextHelper securityContextHelper,
        ChatWebSocketHandler webSocketHandler,
        OpenWaService openWaService,
        TelegramAlertService telegramAlertService
    ) {
        this.conversationRepository = conversationRepository;
        this.messageRepository = messageRepository;
        this.appointmentRepository = appointmentRepository;
        this.employeeRepository = employeeRepository;
        this.customerRepository = customerRepository;
        this.settingsRepository = settingsRepository;
        this.auditLogRepository = auditLogRepository;
        this.securityContextHelper = securityContextHelper;
        this.webSocketHandler = webSocketHandler;
        this.openWaService = openWaService;
        this.telegramAlertService = telegramAlertService;
    }

    @Transactional(readOnly = true)
    public ChatPresenceDto getPresence() {
        return new ChatPresenceDto(true, webSocketHandler.getOnlineAdminCount());
    }

    @Transactional(readOnly = true)
    public List<ChatConversationDto> getAllConversationsForAdmin() {
        return conversationRepository.findAllByOrderByLastMessageAtDesc().stream()
            .map(this::toConversationDto)
            .toList();
    }

    @Transactional(readOnly = true)
    public List<ChatConversationDto> getPortalConversations() {
        CurrentUserPrincipal actor = securityContextHelper.requireCurrentUser();
        if (actor.role() == UserRole.ADMIN) {
            return getAllConversationsForAdmin();
        }
        List<ChatConversationEntity> all = conversationRepository.findAllByOrderByLastMessageAtDesc();
        if (actor.role() == UserRole.CUSTOMER) {
            String myEmail = actor.email() != null ? actor.email().toLowerCase() : "";
            CustomerEntity cust = customerRepository.findByUserId(actor.userId()).orElse(null);
            List<String> myAptIds = cust != null
                ? appointmentRepository.findByCustomerIdOrderByAppointmentDateDescStartTimeDesc(cust.getId())
                    .stream().map(AppointmentEntity::getId).toList()
                : List.of();
            return all.stream()
                .filter(c ->
                    (c.getAppointmentId() != null && myAptIds.contains(c.getAppointmentId()))
                    || (!myEmail.isEmpty() && myEmail.equalsIgnoreCase(c.getVisitorEmail() != null ? c.getVisitorEmail() : ""))
                )
                .map(this::toConversationDto)
                .toList();
        }
        if (actor.role() == UserRole.EMPLOYEE) {
            String myEmail = actor.email() != null ? actor.email().toLowerCase() : "";
            EmployeeEntity emp = employeeRepository.findByUserId(actor.userId()).orElse(null);
            List<String> assignedAptIds = emp != null
                ? appointmentRepository.findByEmployeeIdOrderByAppointmentDateDescStartTimeDesc(emp.getId())
                    .stream().map(AppointmentEntity::getId).toList()
                : List.of();
            return all.stream()
                .filter(c ->
                    ("EMPLOYEE".equalsIgnoreCase(c.getType()) && !myEmail.isEmpty()
                        && myEmail.equalsIgnoreCase(c.getVisitorEmail() != null ? c.getVisitorEmail() : ""))
                    || (c.getAppointmentId() != null && assignedAptIds.contains(c.getAppointmentId()))
                )
                .map(this::toConversationDto)
                .toList();
        }
        return List.of();
    }

    @Transactional
    public ChatConversationDto openEmployeeChat(OpenEmployeeChatRequest req) {
        CurrentUserPrincipal actor = securityContextHelper.requireCurrentUser();
        EmployeeEntity emp = employeeRepository.findById(req.employeeId().trim())
            .orElseThrow(() -> ApiException.notFound("Employee not found."));
        String empEmail = emp.getEmail() != null ? emp.getEmail().toLowerCase() : "";

        ChatConversationEntity conv = conversationRepository.findAllByOrderByLastMessageAtDesc().stream()
            .filter(c -> "EMPLOYEE".equalsIgnoreCase(c.getType())
                && !empEmail.isEmpty()
                && empEmail.equalsIgnoreCase(c.getVisitorEmail() != null ? c.getVisitorEmail() : ""))
            .findFirst()
            .orElse(null);

        Instant now = Instant.now();
        if (conv == null) {
            conv = new ChatConversationEntity();
            conv.setId("conv-" + UUID.randomUUID());
            conv.setType("EMPLOYEE");
            conv.setVisitorName(emp.getFullName());
            conv.setVisitorEmail(empEmail);
            conv.setVisitorPhone(emp.getPhone());
            conv.setVisitorToken("emp-" + emp.getId());
            conv.setStatus("OPEN");
            conv.setUnreadAdminCount(0);
            conv.setLastMessagePreview("Direct chat with " + emp.getFullName());
            conv.setLastMessageAt(now);
            conv.setCreatedAt(now);
            conversationRepository.save(conv);
        }

        if (req.initialMessage() != null && !req.initialMessage().isBlank()) {
            String body = req.initialMessage().trim();
            ChatMessageEntity msg = saveMessage(conv.getId(), "ADMIN", actor.fullName(), body, now);
            conv.setLastMessagePreview(preview(body));
            conv.setLastMessageAt(now);
            conversationRepository.save(conv);
            ChatConversationDto convDto = toConversationDto(conv);
            webSocketHandler.broadcastNewMessage(conv.getId(), toMessageDto(msg), convDto);
            return convDto;
        }
        return toConversationDto(conv);
    }

    @Transactional(readOnly = true)
    public List<ChatConversationDto> getVisitorConversations(String visitorToken) {
        if (visitorToken == null || visitorToken.isBlank()) {
            return List.of();
        }
        return conversationRepository.findByVisitorTokenOrderByLastMessageAtDesc(visitorToken.trim()).stream()
            .map(this::toConversationDto)
            .toList();
    }

    @Transactional(readOnly = true)
    public List<ChatMessageDto> getMessages(String conversationId, String visitorToken) {
        ChatConversationEntity conv = conversationRepository.findById(conversationId)
            .orElseThrow(() -> ApiException.notFound("Conversation not found."));
        authorizeAccess(conv, visitorToken);
        return messageRepository.findByConversationIdOrderByCreatedAtAsc(conversationId).stream()
            .map(this::toMessageDto)
            .toList();
    }

    @Transactional
    public ChatConversationDto startEnquiry(CreateEnquiryChatRequest req) {
        Instant now = Instant.now();
        String trimmedMsg = req.message().trim();

        ChatConversationEntity conv = new ChatConversationEntity();
        conv.setId("conv-" + UUID.randomUUID());
        conv.setType("ENQUIRY");
        conv.setVisitorName(req.visitorName().trim());
        conv.setVisitorEmail(req.visitorEmail() != null ? req.visitorEmail().trim().toLowerCase() : null);
        conv.setVisitorPhone(req.visitorPhone() != null ? req.visitorPhone().trim() : null);
        conv.setVisitorToken(req.visitorToken().trim());
        conv.setStatus("OPEN");
        conv.setUnreadAdminCount(1);
        conv.setLastMessagePreview(preview(trimmedMsg));
        conv.setLastMessageAt(now);
        conv.setCreatedAt(now);
        conversationRepository.save(conv);

        ChatMessageEntity msg = saveMessage(conv.getId(), "CUSTOMER", conv.getVisitorName(), trimmedMsg, now);
        ChatConversationDto convDto = toConversationDto(conv);
        webSocketHandler.broadcastNewMessage(conv.getId(), toMessageDto(msg), convDto);

        String enquiryAlert = "New SalonFlow Enquiry\nFrom: " + conv.getVisitorName()
            + (conv.getVisitorPhone() != null ? " (" + conv.getVisitorPhone() + ")" : "")
            + "\nMessage: " + trimmedMsg;
        telegramAlertService.notifyAdminAsync(enquiryAlert);
        openWaService.notifyAdminAsync(enquiryAlert);
        return convDto;
    }

    @Transactional
    public ChatConversationDto ensureBookingConversation(AppointmentEntity apt, String visitorToken) {
        ChatConversationEntity existing = conversationRepository.findByAppointmentId(apt.getId()).orElse(null);
        if (existing != null) {
            if (visitorToken != null && !visitorToken.isBlank() && existing.getVisitorToken().startsWith("booking-")) {
                existing.setVisitorToken(visitorToken.trim());
                conversationRepository.save(existing);
            }
            return toConversationDto(existing);
        }

        BusinessSettingsEntity settings = settingsRepository.findById("default").orElse(null);
        String currency = settings != null && settings.getCurrency() != null ? settings.getCurrency() : "KES";
        int depositPct = settings != null ? settings.getDepositPercent() : 50;
        String extra = settings != null && settings.getPaymentInstructions() != null
            && !settings.getPaymentInstructions().isBlank()
            ? "\n\n" + settings.getPaymentInstructions().trim()
            : "";

        BigDecimal total = apt.getPriceSnapshotKes() != null ? apt.getPriceSnapshotKes() : BigDecimal.ZERO;
        BigDecimal deposit = apt.getDepositAmountKes() != null && apt.getDepositAmountKes().compareTo(BigDecimal.ZERO) > 0
            ? apt.getDepositAmountKes()
            : total.multiply(BigDecimal.valueOf(depositPct)).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
        BigDecimal balance = total.subtract(deposit).max(BigDecimal.ZERO);

        Instant now = Instant.now();
        String welcome = "Booking " + apt.getBookingReference() + " created for " + apt.getService().getName()
            + " on " + apt.getAppointmentDate() + " at " + DtoMapper.fmtTime(apt.getStartTime()) + ".\n\n"
            + "Total Service Price: " + currency + " " + total.stripTrailingZeros().toPlainString() + "\n"
            + "Required " + depositPct + "% Booking Fee / Deposit: " + currency + " " + deposit.stripTrailingZeros().toPlainString() + "\n"
            + "Remaining Balance at Studio: " + currency + " " + balance.stripTrailingZeros().toPlainString()
            + extra;

        ChatConversationEntity conv = new ChatConversationEntity();
        conv.setId("conv-" + UUID.randomUUID());
        conv.setType("BOOKING");
        conv.setAppointmentId(apt.getId());
        conv.setBookingReference(apt.getBookingReference());
        conv.setVisitorName(apt.getCustomer().getFullName());
        conv.setVisitorEmail(apt.getCustomer().getEmail());
        conv.setVisitorPhone(apt.getCustomer().getPhone());
        conv.setVisitorToken(
            visitorToken != null && !visitorToken.isBlank()
                ? visitorToken.trim()
                : "booking-" + apt.getBookingReference()
        );
        conv.setStatus("OPEN");
        conv.setUnreadAdminCount(1);
        conv.setLastMessagePreview(preview(welcome));
        conv.setLastMessageAt(now);
        conv.setCreatedAt(now);
        conversationRepository.save(conv);

        ChatMessageEntity sysMsg = saveMessage(conv.getId(), "SYSTEM", "SalonFlow Booking Desk", welcome, now);
        ChatConversationDto convDto = toConversationDto(conv);
        webSocketHandler.broadcastNewMessage(conv.getId(), toMessageDto(sysMsg), convDto);

        String bookingAlert = "New SalonFlow Booking!\nClient: " + apt.getCustomer().getFullName()
            + "\nPhone: " + apt.getCustomer().getPhone()
            + "\nEmail: " + apt.getCustomer().getEmail()
            + "\n" + welcome;
        telegramAlertService.notifyAdminAsync(bookingAlert);
        openWaService.notifyAdminAsync(bookingAlert);
        return convDto;
    }

    @Transactional
    public ChatConversationDto openBookingChat(OpenBookingChatRequest req) {
        AppointmentEntity apt = appointmentRepository.findByBookingReferenceIgnoreCase(req.bookingReference().trim())
            .orElseThrow(() -> ApiException.notFound("Booking reference not found."));
        return ensureBookingConversation(apt, req.visitorToken());
    }

    @Transactional
    public ChatMessageDto sendMessage(String conversationId, SendChatMessageRequest req) {
        ChatConversationEntity conv = conversationRepository.findById(conversationId)
            .orElseThrow(() -> ApiException.notFound("Conversation not found."));
        CurrentUserPrincipal actor = securityContextHelper.getOptionalCurrentUser();
        boolean isAdmin = actor != null && actor.role() == UserRole.ADMIN;
        boolean isEmployee = actor != null && actor.role() == UserRole.EMPLOYEE;

        if (!isAdmin) {
            authorizeAccess(conv, req.visitorToken());
        }

        Instant now = Instant.now();
        String body = req.body().trim();
        String senderRole = isAdmin ? "ADMIN" : (isEmployee ? "EMPLOYEE" : "CUSTOMER");
        String senderName = isAdmin || isEmployee
            ? actor.fullName()
            : (actor != null ? actor.fullName()
                : (req.senderName() != null && !req.senderName().isBlank() ? req.senderName().trim() : conv.getVisitorName()));

        ChatMessageEntity msg = saveMessage(conv.getId(), senderRole, senderName, body, now);
        conv.setLastMessagePreview(preview(body));
        conv.setLastMessageAt(now);
        conv.setStatus("OPEN");
        conv.setUnreadAdminCount(isAdmin ? 0 : conv.getUnreadAdminCount() + 1);
        conversationRepository.save(conv);

        ChatMessageDto msgDto = toMessageDto(msg);
        webSocketHandler.broadcastNewMessage(conv.getId(), msgDto, toConversationDto(conv));
        if (!isAdmin) {
            telegramAlertService.notifyAdminAsync(
                "New Inbox Message (" + (conv.getBookingReference() != null ? conv.getBookingReference() : conv.getType()) + ")\n"
                    + "From: " + senderName + "\n" + body
            );
        }
        return msgDto;
    }

    @Transactional
    public ChatConversationDto markReadByAdmin(String conversationId) {
        ChatConversationEntity conv = conversationRepository.findById(conversationId)
            .orElseThrow(() -> ApiException.notFound("Conversation not found."));
        conv.setUnreadAdminCount(0);
        conversationRepository.save(conv);
        ChatConversationDto dto = toConversationDto(conv);
        webSocketHandler.broadcastConversationUpdated(conv.getId(), dto);
        return dto;
    }

    @Transactional
    public ChatConversationDto markDepositPaidAndConfirm(String conversationId) {
        CurrentUserPrincipal actor = securityContextHelper.requireCurrentUser();
        ChatConversationEntity conv = conversationRepository.findById(conversationId)
            .orElseThrow(() -> ApiException.notFound("Conversation not found."));
        if (conv.getAppointmentId() == null) {
            throw ApiException.badRequest("This conversation is not linked to a booking.");
        }
        AppointmentEntity apt = appointmentRepository.findById(conv.getAppointmentId())
            .orElseThrow(() -> ApiException.notFound("Linked appointment not found."));

        Instant now = Instant.now();
        apt.setDepositPaid(true);
        apt.setDepositPaidAt(now);
        if (apt.getStatus() == AppointmentStatus.PENDING) {
            apt.setStatus(AppointmentStatus.CONFIRMED);
        }
        apt.setUpdatedAt(now);
        appointmentRepository.save(apt);

        String notice = "Booking fee / deposit verified by " + actor.fullName()
            + ". Your appointment " + apt.getBookingReference() + " is now CONFIRMED. We look forward to welcoming you!";
        ChatMessageEntity sysMsg = saveMessage(conv.getId(), "SYSTEM", "SalonFlow Booking Desk", notice, now);
        conv.setLastMessagePreview(preview(notice));
        conv.setLastMessageAt(now);
        conv.setUnreadAdminCount(0);
        conversationRepository.save(conv);

        AuditLogEntity audit = new AuditLogEntity();
        audit.setId("aud-" + UUID.randomUUID());
        audit.setActorUserId(actor.userId());
        audit.setActorName(actor.fullName());
        audit.setActorRole(actor.role());
        audit.setAction("VERIFY_BOOKING_DEPOSIT");
        audit.setEntityType("APPOINTMENT");
        audit.setEntityId(apt.getId());
        audit.setSummary("Verified deposit & confirmed " + apt.getBookingReference() + " via Inbox.");
        audit.setCreatedAt(now);
        auditLogRepository.save(audit);

        ChatConversationDto dto = toConversationDto(conv);
        webSocketHandler.broadcastNewMessage(conv.getId(), toMessageDto(sysMsg), dto);
        openWaService.notifyPhoneAsync(apt.getCustomer().getPhone(), notice);
        return dto;
    }

    private void authorizeAccess(ChatConversationEntity conv, String visitorToken) {
        CurrentUserPrincipal actor = securityContextHelper.getOptionalCurrentUser();
        if (actor != null) {
            if (actor.role() == UserRole.ADMIN) {
                return;
            }
            String myEmail = actor.email() != null ? actor.email().toLowerCase() : "";
            String convEmail = conv.getVisitorEmail() != null ? conv.getVisitorEmail().toLowerCase() : "";
            if (!myEmail.isEmpty() && myEmail.equals(convEmail)) {
                return;
            }
            if (conv.getAppointmentId() != null) {
                AppointmentEntity apt = appointmentRepository.findById(conv.getAppointmentId()).orElse(null);
                if (apt != null) {
                    if (actor.role() == UserRole.CUSTOMER
                        && apt.getCustomer().getUser() != null
                        && actor.userId().equals(apt.getCustomer().getUser().getId())) {
                        return;
                    }
                    if (actor.role() == UserRole.EMPLOYEE
                        && apt.getEmployee().getUser() != null
                        && actor.userId().equals(apt.getEmployee().getUser().getId())) {
                        return;
                    }
                }
            }
        }
        if (visitorToken == null || visitorToken.isBlank() || !conv.getVisitorToken().equals(visitorToken.trim())) {
            throw ApiException.forbidden("Not authorized to access this conversation.");
        }
    }

    private ChatMessageEntity saveMessage(String convId, String role, String name, String body, Instant now) {
        ChatMessageEntity msg = new ChatMessageEntity();
        msg.setId("msg-" + UUID.randomUUID());
        msg.setConversationId(convId);
        msg.setSenderRole(role);
        msg.setSenderName(name);
        msg.setBody(body);
        msg.setCreatedAt(now);
        return messageRepository.save(msg);
    }

    private ChatMessageDto toMessageDto(ChatMessageEntity m) {
        return new ChatMessageDto(
            m.getId(),
            m.getConversationId(),
            m.getSenderRole(),
            m.getSenderName(),
            m.getBody(),
            m.getCreatedAt().toString()
        );
    }

    private ChatConversationDto toConversationDto(ChatConversationEntity c) {
        AppointmentEntity apt = c.getAppointmentId() != null
            ? appointmentRepository.findById(c.getAppointmentId()).orElse(null)
            : null;
        return new ChatConversationDto(
            c.getId(),
            c.getType(),
            c.getAppointmentId(),
            c.getBookingReference(),
            c.getVisitorName(),
            c.getVisitorEmail(),
            c.getVisitorPhone(),
            c.getStatus(),
            c.getUnreadAdminCount(),
            c.getLastMessagePreview(),
            c.getLastMessageAt().toString(),
            c.getCreatedAt().toString(),
            apt != null ? apt.getPriceSnapshotKes() : null,
            apt != null ? apt.getDepositAmountKes() : null,
            apt != null && apt.isDepositPaid(),
            apt != null ? apt.getStatus().name() : null,
            apt != null ? apt.getService().getName() : null,
            apt != null ? apt.getAppointmentDate().toString() : null,
            apt != null ? DtoMapper.fmtTime(apt.getStartTime()) : null
        );
    }

    private String preview(String text) {
        String single = text.replaceAll("\\s+", " ").trim();
        return single.length() > 110 ? single.substring(0, 107) + "..." : single;
    }
}
