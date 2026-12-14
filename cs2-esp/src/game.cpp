#include "game.hpp"

#include <algorithm>
#include <cstring>

namespace {

// Source 2 keeps entities in 512-entry chunks reached through a pointer table.
// [unverified | public dumper convention | confirm the two strides in ReClass]
constexpr int kChunkMask      = 0x1FF;
constexpr int kChunkShift     = 9;
constexpr int kIndexMask      = 0x7FFF;
constexpr int kMaxControllers = 64;

constexpr float kUnitsToMeters = 0.0254f; // 1 world unit == 1 inch (nominal)

} // namespace

GameReader::GameReader(const Process& proc, const Offsets& off)
    : proc_(proc), off_(off)
{
    for (const BonePair& pair : off_.bones) {
        max_bone_index_ = std::max({ max_bone_index_, pair.a, pair.b });
    }
}

std::uint64_t GameReader::entity_from_index(std::uint64_t list_base, int index) const
{
    if (list_base == 0 || index < 0 || index > kIndexMask) return 0;

    const std::uint64_t table = list_base + 0x8ull * static_cast<std::uint64_t>((index & kIndexMask) >> kChunkShift)
                              + off_.entityListChunkTable.value;

    std::uint64_t chunk = 0;
    if (!proc_.read(table, chunk)) return 0;
    if (!Process::plausible_pointer(chunk)) return 0;

    std::uint64_t entity = 0;
    const std::uint64_t slot = chunk + off_.entityChunkStride.value * static_cast<std::uint64_t>(index & kChunkMask);
    if (!proc_.read(slot, entity)) return 0;
    if (!Process::plausible_pointer(entity)) return 0;

    return entity;
}

std::uint64_t GameReader::pawn_from_handle(std::uint64_t list_base, std::uint32_t handle) const
{
    if (handle == 0 || handle == 0xFFFFFFFFu) return 0;
    return entity_from_index(list_base, static_cast<int>(handle & kIndexMask));
}

bool GameReader::read_dormant(std::uint64_t pawn, bool& dormant) const
{
    dormant = false;
    if (!off_.dormant_ready()) return false;

    std::uint64_t scene = 0;
    if (!proc_.read(pawn + off_.m_pGameSceneNode.value, scene)) return false;
    if (!Process::plausible_pointer(scene)) return false;

    std::uint8_t flag = 0;
    if (!proc_.read(scene + off_.m_bDormant.value, flag)) return false;

    dormant = flag != 0;
    return true;
}

bool GameReader::read_bones(std::uint64_t pawn, PlayerView& out) const
{
    out.has_bones = false;
    out.bones.clear();

    if (!off_.skeleton_ready()) return false;
    if (max_bone_index_ < 0 || max_bone_index_ > 255) return false;

    std::uint64_t scene = 0;
    if (!proc_.read(pawn + off_.m_pGameSceneNode.value, scene)) return false;
    if (!Process::plausible_pointer(scene)) return false;

    std::uint64_t bone_array = 0;
    if (!proc_.read(scene + off_.m_modelState.value + off_.m_boneArray.value, bone_array)) return false;
    if (!Process::plausible_pointer(bone_array)) return false;

    const std::size_t stride = static_cast<std::size_t>(off_.boneEntryStride.value);
    const std::size_t count  = static_cast<std::size_t>(max_bone_index_) + 1;
    if (stride < sizeof(Vec3) || stride > 0x100) return false;

    std::vector<std::uint8_t> raw(count * stride, 0);
    if (!proc_.read_raw(bone_array, raw.data(), raw.size())) return false;

    out.bones.assign(count, Vec3{});
    for (std::size_t i = 0; i < count; ++i) {
        Vec3 pos{};
        std::memcpy(&pos, raw.data() + i * stride, sizeof(Vec3));
        if (!pos.plausible()) {
            out.bones.clear();
            return false;
        }
        out.bones[i] = pos;
    }

    out.has_bones = true;
    return true;
}

bool GameReader::update(const Settings& settings, Snapshot& out)
{
    out = Snapshot{};
    error_.clear();

    if (!proc_.attached() || !proc_.alive()) {
        error_ = "process gone";
        return false;
    }
    if (!proc_.client().valid()) {
        error_ = "client.dll not resolved";
        return false;
    }

    const std::uint64_t client_base = proc_.client().base;

    // --- view-projection matrix -----------------------------------------
    if (off_.dwViewMatrix.has()) {
        const std::uint64_t addr = client_base + off_.dwViewMatrix.value;
        if (proc_.in_client(addr, sizeof(Mat4)) && proc_.read(addr, out.vp) && out.vp.finite()) {
            out.valid = !out.vp.identity_like();
        }
    }
    if (!out.valid) {
        out.note = off_.dwViewMatrix.has() ? "view matrix read failed or is zero"
                                           : "dwViewMatrix unset - ESP gated";
        return false;
    }

    // --- local player ----------------------------------------------------
    std::uint64_t local_pawn = 0;
    if (off_.dwLocalPlayerPawn.has()) {
        const std::uint64_t addr = client_base + off_.dwLocalPlayerPawn.value;
        if (proc_.in_client(addr, sizeof(std::uint64_t)) && proc_.read(addr, local_pawn)
            && Process::plausible_pointer(local_pawn)) {
            if (off_.m_vOldOrigin.has() && proc_.read(local_pawn + off_.m_vOldOrigin.value, out.local_origin)
                && out.local_origin.plausible()) {
                out.have_local = true;
            }
            if (off_.m_iTeamNum.has()) {
                std::uint8_t team = 0;
                if (proc_.read(local_pawn + off_.m_iTeamNum.value, team) && team <= 3) {
                    out.local_team = static_cast<int>(team);
                }
            }
        }
    }

    // --- entity walk ------------------------------------------------------
    if (!off_.entity_walk_ready()) {
        out.note = "entity list offsets unset - no players enumerated";
        return true;
    }
    if (!off_.m_vOldOrigin.has()) {
        out.note = "m_vOldOrigin unset - positions unavailable, player loop skipped";
        return true;
    }

    const std::uint64_t list_addr = client_base + off_.dwEntityList.value;
    if (!proc_.in_client(list_addr, sizeof(std::uint64_t))) {
        out.note = "dwEntityList falls outside client.dll - wrong build";
        return true;
    }

    std::uint64_t list_base = 0;
    if (!proc_.read(list_addr, list_base) || !Process::plausible_pointer(list_base)) {
        out.note = "entity list pointer unreadable";
        return true;
    }

    out.players.reserve(kMaxControllers);

    for (int i = 1; i <= kMaxControllers; ++i) {
        const std::uint64_t controller = entity_from_index(list_base, i);
        if (controller == 0) continue;

        std::uint32_t pawn_handle = 0;
        if (!proc_.read(controller + off_.m_hPlayerPawn.value, pawn_handle)) continue;

        const std::uint64_t pawn = pawn_from_handle(list_base, pawn_handle);
        if (pawn == 0 || pawn == local_pawn) continue;

        PlayerView pv{};
        pv.index = i;

        if (off_.m_iTeamNum.has()) {
            std::uint8_t team = 0;
            if (!proc_.read(pawn + off_.m_iTeamNum.value, team)) continue;
            if (team > 3) continue;
            pv.team = static_cast<int>(team);
        }

        if (off_.m_lifeState.has()) {
            std::uint8_t life = 1;
            if (!proc_.read(pawn + off_.m_lifeState.value, life)) continue;
            pv.alive = (life == 0);
        } else {
            pv.alive = true; // unknown: assume alive, health gate catches corpses
        }

        if (off_.health_ready()) {
            std::int32_t hp = 0;
            if (!proc_.read(pawn + off_.m_iHealth.value, hp)) continue;
            if (hp <= 0 || hp > 1000) continue;
            pv.health = hp;
        }

        if (!pv.alive) continue;

        if (!proc_.read(pawn + off_.m_vOldOrigin.value, pv.origin)) continue;
        if (!pv.origin.plausible()) continue;

        if (settings.skip_dormant) {
            bool dormant = false;
            if (read_dormant(pawn, dormant) && dormant) continue;
            pv.dormant = dormant;
        }

        float head_offset = settings.fallback_height;
        if (off_.view_offset_ready()) {
            Vec3 view_offset{};
            if (proc_.read(pawn + off_.m_vecViewOffset.value, view_offset) && view_offset.plausible()
                && view_offset.z > 1.0f && view_offset.z < 200.0f) {
                head_offset = view_offset.z + 8.0f; // eyes -> crown of the head
            }
        }
        pv.head = pv.origin + Vec3{ 0.0f, 0.0f, head_offset };

        if (out.have_local) {
            pv.distance_m = (pv.origin - out.local_origin).length() * kUnitsToMeters;
        }

        pv.enemy = (out.local_team != 0 && pv.team != 0 && pv.team != out.local_team);
        if (settings.enemies_only && out.local_team != 0 && !pv.enemy) continue;
        if (out.have_local && settings.max_distance_m > 0.0f && pv.distance_m > settings.max_distance_m) continue;

        if (off_.name_ready()) {
            std::string name;
            if (proc_.read_inline_string(controller + off_.m_iszPlayerName.value, 128, name)) {
                pv.name = std::move(name);
            }
        }

        if (settings.draw_skeleton) {
            read_bones(pawn, pv);
        }

        out.players.push_back(std::move(pv));
    }

    return true;
}
