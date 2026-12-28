package com.jimmyaviation.website.service;

import java.util.Comparator;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.jimmyaviation.website.dto.AlbumDetail;
import com.jimmyaviation.website.dto.AlbumRequest;
import com.jimmyaviation.website.entity.Album;
import com.jimmyaviation.website.entity.Spotting;
import com.jimmyaviation.website.repository.AlbumRepository;
import com.jimmyaviation.website.repository.SpottingRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AlbumService {

    private final AlbumRepository albumRepository;
    private final SpottingRepository spottingRepository;
    private final PhotoService photoService;

    public List<Album> listAlbums() {
        return albumRepository.findAll().stream()
                .sorted(Comparator.comparing(Album::getCreatedAt).reversed())
                .toList();
    }

    public AlbumDetail getAlbum(UUID id) {
        Album album = find(id);
        return AlbumDetail.of(album, spottingRepository.findByAlbumIdOrderBySpotDateDesc(id));
    }

    @Transactional
    public AlbumDetail create(AlbumRequest request) {
        Album album = new Album();
        album.setName(checkName(request.name()));
        album.setDescription(blankToNull(request.description()));
        album.setCoverUrl(blankToNull(request.coverUrl()));
        // written now: the spottings' update below goes straight to the database and needs the album there
        album = albumRepository.saveAndFlush(album);
        if (request.spottingIds() != null) moveIn(album.getId(), request.spottingIds());
        return getAlbum(album.getId());
    }

    // name, description and cover
    @Transactional
    public AlbumDetail update(UUID id, AlbumRequest request) {
        Album album = find(id);
        if (request.name() != null) album.setName(checkName(request.name()));
        if (request.description() != null) album.setDescription(blankToNull(request.description()));
        String oldCover = album.getCoverUrl();
        if (request.coverUrl() != null) album.setCoverUrl(blankToNull(request.coverUrl()));
        albumRepository.saveAndFlush(album);
        // a replaced cover that was uploaded just for this album goes from the bucket
        if (!Objects.equals(oldCover, album.getCoverUrl())) deleteIfUnused(oldCover);
        return getAlbum(id);
    }

    // moves the spottings into this album, out of any album they were in
    @Transactional
    public AlbumDetail addSpottings(UUID id, List<UUID> spottingIds) {
        find(id);
        moveIn(id, spottingIds);
        return getAlbum(id);
    }

    @Transactional
    public AlbumDetail removeSpotting(UUID id, UUID spottingId) {
        Album album = find(id);
        Spotting spotting = spottingRepository.findById(spottingId)
                .orElseThrow(() -> new IllegalArgumentException("Spotting not found"));
        if (id.equals(spotting.getAlbumId())) {
            spotting.setAlbumId(null);
            spottingRepository.save(spotting);
            // its photo was the cover: the album falls back to its newest photo
            if (Objects.equals(album.getCoverUrl(), spotting.getPhotoUrl())) {
                album.setCoverUrl(null);
                albumRepository.save(album);
            }
        }
        return getAlbum(id);
    }

    // the spottings stay, outside any album; a separately uploaded cover is deleted
    @Transactional
    public void delete(UUID id) {
        Album album = find(id);
        spottingRepository.emptyAlbum(id);
        albumRepository.delete(album);
        albumRepository.flush();
        deleteIfUnused(album.getCoverUrl());
    }

    // a spotting's photo is about to be deleted: albums using it as their cover fall back to their newest photo
    @Transactional
    public void photoDeleted(String photoUrl) {
        for (Album album : albumRepository.findByCoverUrl(photoUrl)) {
            album.setCoverUrl(null);
            albumRepository.save(album);
        }
    }

    // a spotting got a new photo: albums using the old one as their cover use the new one
    @Transactional
    public void photoReplaced(String oldUrl, String newUrl) {
        if (oldUrl == null || oldUrl.equals(newUrl)) return;
        for (Album album : albumRepository.findByCoverUrl(oldUrl)) {
            album.setCoverUrl(newUrl);
            albumRepository.save(album);
        }
    }

    private void moveIn(UUID albumId, List<UUID> spottingIds) {
        if (spottingIds.isEmpty()) return;
        // a spotting leaving another album whose cover is its photo: that album falls back to its newest
        for (Spotting s : spottingRepository.findAllById(spottingIds)) {
            UUID from = s.getAlbumId();
            if (from == null || from.equals(albumId)) continue;
            albumRepository.findById(from)
                    .filter(a -> Objects.equals(a.getCoverUrl(), s.getPhotoUrl()))
                    .ifPresent(a -> { a.setCoverUrl(null); albumRepository.save(a); });
        }
        albumRepository.flush();
        spottingRepository.moveToAlbum(spottingIds, albumId);
    }

    // an uploaded cover no spotting or album uses any more
    private void deleteIfUnused(String photoUrl) {
        if (photoUrl == null) return;
        if (spottingRepository.existsByPhotoUrl(photoUrl) || !albumRepository.findByCoverUrl(photoUrl).isEmpty()) return;
        photoService.deletePhoto(photoUrl);
    }

    private Album find(UUID id) {
        return albumRepository.findById(id).orElseThrow(() -> new IllegalArgumentException("Album not found"));
    }

    private static String checkName(String name) {
        String trimmed = name == null ? "" : name.trim();
        if (trimmed.isEmpty()) throw new IllegalArgumentException("Please give the album a name");
        if (trimmed.length() > 120) throw new IllegalArgumentException("The name can be up to 120 characters");
        return trimmed;
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
