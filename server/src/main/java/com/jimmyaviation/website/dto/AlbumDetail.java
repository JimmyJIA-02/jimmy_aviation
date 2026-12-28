package com.jimmyaviation.website.dto;

import java.util.List;
import java.util.UUID;

import com.jimmyaviation.website.entity.Album;
import com.jimmyaviation.website.entity.Spotting;

// An album with its spottings, newest first, for the album page
public record AlbumDetail(UUID id, String name, String description, String coverUrl, List<Spotting> spottings) {
    public static AlbumDetail of(Album album, List<Spotting> spottings) {
        return new AlbumDetail(album.getId(), album.getName(), album.getDescription(), album.getCoverUrl(), spottings);
    }
}
