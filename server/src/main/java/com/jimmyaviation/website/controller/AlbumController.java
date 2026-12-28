package com.jimmyaviation.website.controller;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.jimmyaviation.website.dto.AlbumDetail;
import com.jimmyaviation.website.dto.AlbumRequest;
import com.jimmyaviation.website.entity.Album;
import com.jimmyaviation.website.service.AlbumService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class AlbumController {

    private final AlbumService albumService;

    // public: the gallery's album cards (which spottings are in each comes with the spottings, as albumId)
    @GetMapping("/albums")
    public ResponseEntity<List<Album>> listAlbums() {
        return ResponseEntity.ok(albumService.listAlbums());
    }

    // public: the album page
    @GetMapping("/albums/{id}")
    public ResponseEntity<AlbumDetail> getAlbum(@PathVariable UUID id) {
        return ResponseEntity.ok(albumService.getAlbum(id));
    }

    // admin: name, description, cover and the ticked spottings
    @PostMapping("/admin/albums")
    public ResponseEntity<AlbumDetail> createAlbum(@RequestBody AlbumRequest request) {
        return ResponseEntity.status(201).body(albumService.create(request));
    }

    // admin: name, description and cover
    @PatchMapping("/admin/albums/{id}")
    public ResponseEntity<AlbumDetail> updateAlbum(@PathVariable UUID id, @RequestBody AlbumRequest request) {
        return ResponseEntity.ok(albumService.update(id, request));
    }

    @PostMapping("/admin/albums/{id}/spottings")
    public ResponseEntity<AlbumDetail> addSpottings(@PathVariable UUID id, @RequestBody AlbumRequest request) {
        return ResponseEntity.ok(albumService.addSpottings(id, request.spottingIds() == null ? List.of() : request.spottingIds()));
    }

    @DeleteMapping("/admin/albums/{id}/spottings/{spottingId}")
    public ResponseEntity<AlbumDetail> removeSpotting(@PathVariable UUID id, @PathVariable UUID spottingId) {
        return ResponseEntity.ok(albumService.removeSpotting(id, spottingId));
    }

    @DeleteMapping("/admin/albums/{id}")
    public ResponseEntity<Map<String, String>> deleteAlbum(@PathVariable UUID id) {
        albumService.delete(id);
        return ResponseEntity.ok(Map.of("message", "Album deleted"));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> handleBadInput(IllegalArgumentException e) {
        return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
    }
}
