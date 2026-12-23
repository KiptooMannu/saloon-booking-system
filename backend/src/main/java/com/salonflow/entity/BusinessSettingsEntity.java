package com.salonflow.entity;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.HashSet;
import java.util.Set;

@Entity
@Table(name = "business_settings")
public class BusinessSettingsEntity {

    @Id
    @Column(length = 64)
    private String id = "default";

    @Column(name = "business_name", nullable = false, length = 160)
    private String businessName;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description = "";

    @Column(name = "logo_url", nullable = false, length = 500)
    private String logoUrl;

    @Column(nullable = false, length = 255)
    private String location;

    @Column(nullable = false, length = 40)
    private String phone;

    @Column(nullable = false, length = 190)
    private String email;

    @Column(nullable = false, length = 10)
    private String currency = "KES";

    @Column(name = "opening_time", nullable = false)
    private LocalTime openingTime;

    @Column(name = "closing_time", nullable = false)
    private LocalTime closingTime;

    @Column(name = "buffer_minutes", nullable = false)
    private int bufferMinutes = 15;

    @Column(name = "cancellation_cutoff_hours", nullable = false)
    private int cancellationCutoffHours = 6;

    @Column(name = "advance_booking_days_limit", nullable = false)
    private int advanceBookingDaysLimit = 30;

    @Enumerated(EnumType.STRING)
    @Column(name = "booking_mode", nullable = false, length = 30)
    private BookingMode bookingMode = BookingMode.MANUAL_APPROVAL;

    @Column(name = "accept_cash", nullable = false)
    private boolean acceptCash = true;

    @Column(name = "accept_manual_mpesa", nullable = false)
    private boolean acceptManualMpesa = true;

    @Column(name = "accept_card", nullable = false)
    private boolean acceptCard = true;

    @Column(name = "mpesa_paybill_or_till", nullable = false, length = 160)
    private String mpesaPaybillOrTill = "";

    @Column(name = "deposit_percent", nullable = false)
    private int depositPercent = 50;

    @Column(name = "payment_instructions", nullable = false, columnDefinition = "TEXT")
    private String paymentInstructions = "";

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "business_working_days", joinColumns = @JoinColumn(name = "settings_id"))
    @Column(name = "day_of_week")
    private Set<Integer> workingDays = new HashSet<>();

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "business_public_holidays", joinColumns = @JoinColumn(name = "settings_id"))
    @Column(name = "holiday_date")
    private Set<LocalDate> publicHolidays = new HashSet<>();

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getBusinessName() { return businessName; }
    public void setBusinessName(String businessName) { this.businessName = businessName; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getLogoUrl() { return logoUrl; }
    public void setLogoUrl(String logoUrl) { this.logoUrl = logoUrl; }
    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getCurrency() { return currency; }
    public void setCurrency(String currency) { this.currency = currency; }
    public LocalTime getOpeningTime() { return openingTime; }
    public void setOpeningTime(LocalTime openingTime) { this.openingTime = openingTime; }
    public LocalTime getClosingTime() { return closingTime; }
    public void setClosingTime(LocalTime closingTime) { this.closingTime = closingTime; }
    public int getBufferMinutes() { return bufferMinutes; }
    public void setBufferMinutes(int bufferMinutes) { this.bufferMinutes = bufferMinutes; }
    public int getCancellationCutoffHours() { return cancellationCutoffHours; }
    public void setCancellationCutoffHours(int cancellationCutoffHours) { this.cancellationCutoffHours = cancellationCutoffHours; }
    public int getAdvanceBookingDaysLimit() { return advanceBookingDaysLimit; }
    public void setAdvanceBookingDaysLimit(int advanceBookingDaysLimit) { this.advanceBookingDaysLimit = advanceBookingDaysLimit; }
    public BookingMode getBookingMode() { return bookingMode; }
    public void setBookingMode(BookingMode bookingMode) { this.bookingMode = bookingMode; }
    public boolean isAcceptCash() { return acceptCash; }
    public void setAcceptCash(boolean acceptCash) { this.acceptCash = acceptCash; }
    public boolean isAcceptManualMpesa() { return acceptManualMpesa; }
    public void setAcceptManualMpesa(boolean acceptManualMpesa) { this.acceptManualMpesa = acceptManualMpesa; }
    public boolean isAcceptCard() { return acceptCard; }
    public void setAcceptCard(boolean acceptCard) { this.acceptCard = acceptCard; }
    public String getMpesaPaybillOrTill() { return mpesaPaybillOrTill; }
    public void setMpesaPaybillOrTill(String mpesaPaybillOrTill) { this.mpesaPaybillOrTill = mpesaPaybillOrTill; }
    public int getDepositPercent() { return depositPercent; }
    public void setDepositPercent(int depositPercent) { this.depositPercent = depositPercent; }
    public String getPaymentInstructions() { return paymentInstructions; }
    public void setPaymentInstructions(String paymentInstructions) { this.paymentInstructions = paymentInstructions; }
    public Set<Integer> getWorkingDays() { return workingDays; }
    public void setWorkingDays(Set<Integer> workingDays) { this.workingDays = workingDays; }
    public Set<LocalDate> getPublicHolidays() { return publicHolidays; }
    public void setPublicHolidays(Set<LocalDate> publicHolidays) { this.publicHolidays = publicHolidays; }
}
