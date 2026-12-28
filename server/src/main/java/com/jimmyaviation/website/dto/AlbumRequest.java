package com.jimmyaviation.website.dto;

import java.util.List;
import java.util.UUID;

// Creating or editing an album. When editing, a field left out (null) stays as it is; an empty
// description or cover clears it (an empty cover means: use the album's newest photo).
public record AlbumRequest(String name, String description, String coverUrl, List<UUID> spottingIds) {}
