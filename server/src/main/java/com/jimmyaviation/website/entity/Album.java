package com.jimmyaviation.website.entity;

import java.time.LocalDateTime;
import java.util.UUID;

import jakarta.persistence.*;
import lombok.Data;

// A named group of spottings, shown in the gallery as one card. A spotting is in at most one album
// (spottings.album_id).
@Data
@Entity
@Table(name = "albums")
public class Album {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, length = 120)
    private String name;

    private String description;

    // a photo key like a spotting's: one of the album's own photos, or a separately uploaded one.
    // Empty: the gallery uses the album's newest photo
    @Column(name = "cover_url")
    private String coverUrl;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();
}
