package com.salonflow.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.HexFormat;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class CloudinaryUploadService {
    private final String cloudName;
    private final String apiKey;
    private final String apiSecret;
    private final String uploadFolder;

    public CloudinaryUploadService(
        @Value("${app.cloudinary.cloud-name}") String cloudName,
        @Value("${app.cloudinary.api-key}") String apiKey,
        @Value("${app.cloudinary.api-secret}") String apiSecret,
        @Value("${app.cloudinary.upload-folder:saloon}") String uploadFolder
    ) {
        this.cloudName = cloudName;
        this.apiKey = apiKey;
        this.apiSecret = apiSecret;
        this.uploadFolder = uploadFolder;
    }

    public Signature createSignature(String folder) {
        requireConfigured();
        String resolvedFolder = (folder == null || folder.isBlank()) ? uploadFolder : folder.trim();
        if (!resolvedFolder.equals(uploadFolder) && !resolvedFolder.startsWith(uploadFolder + "/")) {
            throw new IllegalArgumentException("Folder must be within " + uploadFolder);
        }
        long timestamp = Instant.now().getEpochSecond();
        String toSign = "folder=" + resolvedFolder + "&timestamp=" + timestamp + apiSecret;
        return new Signature(cloudName, apiKey, timestamp, resolvedFolder, sha1(toSign));
    }

    private void requireConfigured() {
        if (cloudName.isBlank() || apiKey.isBlank() || apiSecret.isBlank()) {
            throw new IllegalStateException("Cloudinary is not configured");
        }
    }

    private String sha1(String value) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-1").digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (Exception e) {
            throw new IllegalStateException("Unable to generate Cloudinary signature", e);
        }
    }

    public record Signature(
        String cloudName,
        String apiKey,
        long timestamp,
        String folder,
        String signature
    ) {}
}
