#pragma once

#include "offsets.hpp"
#include "process.hpp"
#include "settings.hpp"
#include "vec_math.hpp"

#include <cstdint>
#include <string>
#include <vector>

struct PlayerView {
    int         index    = 0;
    std::string name;
    int         health   = 0;
    int         team     = 0;
    bool        alive    = false;
    bool        enemy    = false;
    bool        dormant  = false;
    Vec3        origin{};
    Vec3        head{};
    float       distance_m = 0.0f;

    bool              has_bones = false;
    std::vector<Vec3> bones;   // indexed by bone id, 0..max referenced id
};

struct Snapshot {
    bool                    valid      = false;
    bool                    have_local = false;
    Mat4                    vp{};
    Vec3                    local_origin{};
    int                     local_team = 0;
    std::vector<PlayerView> players;
    std::string             note;      // why a frame came back thin
};

class GameReader {
public:
    GameReader(const Process& proc, const Offsets& off);

    // Rebuilds the snapshot from scratch every frame: nothing stale survives.
    bool update(const Settings& settings, Snapshot& out);

    const std::string& last_error() const noexcept { return error_; }

private:
    std::uint64_t entity_from_index(std::uint64_t list_base, int index) const;
    std::uint64_t pawn_from_handle(std::uint64_t list_base, std::uint32_t handle) const;
    bool          read_bones(std::uint64_t pawn, PlayerView& out) const;
    bool          read_dormant(std::uint64_t pawn, bool& dormant) const;

    const Process& proc_;
    const Offsets& off_;
    std::string    error_;
    int            max_bone_index_ = 0;
};
