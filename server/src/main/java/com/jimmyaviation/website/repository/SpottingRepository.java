package com.jimmyaviation.website.repository;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.jimmyaviation.website.entity.Spotting;
import java.time.LocalDate;


public interface SpottingRepository extends JpaRepository<Spotting, UUID> {
    List<Spotting> findByAirlineId(UUID airlineId);
    List<Spotting> findByAircraftId(UUID aircraftId);
    List<Spotting> findBySpotLocation(UUID AirportId);
    List<Spotting> findBySpotDate(LocalDate spotDate);
    List<Spotting> findByAlbumIdOrderBySpotDateDesc(UUID albumId);
    boolean existsByPhotoUrl(String photoUrl);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("UPDATE Spotting s SET s.albumId = :albumId WHERE s.id IN :ids")
    int moveToAlbum(@Param("ids") List<UUID> ids, @Param("albumId") UUID albumId);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("UPDATE Spotting s SET s.albumId = null WHERE s.albumId = :albumId")
    int emptyAlbum(@Param("albumId") UUID albumId);

    @Modifying
    @Query("UPDATE Spotting s SET s.likes = s.likes + 1 WHERE s.id = :id")
    int incrementLikes(@Param("id") UUID id);
}
