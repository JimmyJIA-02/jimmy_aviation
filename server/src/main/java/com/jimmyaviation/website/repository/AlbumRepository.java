package com.jimmyaviation.website.repository;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.jimmyaviation.website.entity.Album;

public interface AlbumRepository extends JpaRepository<Album, UUID> {
    List<Album> findByCoverUrl(String coverUrl);
}
