package com.salonflow.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailDispatchService {

    private final JavaMailSender mailSender;
    private final String mailHost;

    @Autowired
    public EmailDispatchService(
        @Autowired(required = false) JavaMailSender mailSender,
        @Value("${spring.mail.host:}") String mailHost
    ) {
        this.mailSender = mailSender;
        this.mailHost = mailHost;
    }

    public String sendEmailIfConfigured(String to, String subject, String body) {
        if (mailSender == null || mailHost == null || mailHost.isBlank()) {
            return "QUEUED";
        }
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setTo(to);
            message.setSubject(subject);
            message.setText(body);
            mailSender.send(message);
            return "SENT";
        } catch (Exception ex) {
            return "QUEUED";
        }
    }
}
