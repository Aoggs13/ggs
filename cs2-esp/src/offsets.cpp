#include "offsets.hpp"

#include <nlohmann/json.hpp>

#include <cstdlib>
#include <fstream>
#include <sstream>

namespace {

bool parse_number(const nlohmann::json& node, std::uint64_t& out)
{
    if (node.is_number_unsigned()) {
        out = node.get<std::uint64_t>();
        return true;
    }
    if (node.is_number_integer()) {
        const std::int64_t v = node.get<std::int64_t>();
        if (v < 0) return false;
        out = static_cast<std::uint64_t>(v);
        return true;
    }
    if (node.is_string()) {
        std::string s = node.get<std::string>();
        if (s.empty()) return false;
        const int base = (s.size() > 2 && s[0] == '0' && (s[1] == 'x' || s[1] == 'X')) ? 16 : 10;
        char* end = nullptr;
        const unsigned long long v = std::strtoull(s.c_str(), &end, base);
        if (end == s.c_str() || (end && *end != '\0')) return false;
        out = static_cast<std::uint64_t>(v);
        return true;
    }
    return false;
}

void take(const nlohmann::json& root, const char* key, Off& dst)
{
    const auto it = root.find(key);
    if (it == root.end()) return;
    std::uint64_t v = 0;
    if (parse_number(*it, v)) dst.assign(v);
}

} // namespace

bool Offsets::entity_walk_ready() const
{
    return dwEntityList.has() && entityListChunkTable.has() && entityChunkStride.has() && m_hPlayerPawn.has();
}

bool Offsets::box_ready() const
{
    return entity_walk_ready() && dwViewMatrix.has() && m_vOldOrigin.has();
}

bool Offsets::health_ready() const
{
    return m_iHealth.has();
}

bool Offsets::name_ready() const
{
    return m_iszPlayerName.has();
}

bool Offsets::skeleton_ready() const
{
    return m_pGameSceneNode.has() && m_modelState.has() && m_boneArray.has() && boneEntryStride.has() && !bones.empty();
}

bool Offsets::dormant_ready() const
{
    return m_pGameSceneNode.has() && m_bDormant.has();
}

bool Offsets::view_offset_ready() const
{
    return m_vecViewOffset.has();
}

std::vector<std::string> Offsets::missing() const
{
    std::vector<std::string> out;
    const struct { const char* name; const Off* off; } table[] = {
        { "dwEntityList",      &dwEntityList },
        { "dwLocalPlayerPawn", &dwLocalPlayerPawn },
        { "dwViewMatrix",      &dwViewMatrix },
        { "m_pGameSceneNode",  &m_pGameSceneNode },
        { "m_modelState",      &m_modelState },
        { "m_boneArray",       &m_boneArray },
        { "m_bDormant",        &m_bDormant },
        { "m_iHealth",         &m_iHealth },
        { "m_iTeamNum",        &m_iTeamNum },
        { "m_lifeState",       &m_lifeState },
        { "m_vOldOrigin",      &m_vOldOrigin },
        { "m_vecViewOffset",   &m_vecViewOffset },
        { "m_hPlayerPawn",     &m_hPlayerPawn },
        { "m_iszPlayerName",   &m_iszPlayerName },
    };
    for (const auto& e : table) {
        if (!e.off->has()) out.emplace_back(e.name);
    }
    if (bones.empty()) out.emplace_back("bones[] (skeleton pairs)");
    return out;
}

std::vector<std::string> Offsets::unverified_defaults() const
{
    std::vector<std::string> out;
    out.emplace_back("entityListChunkTable = 0x10 (convention, unverified on your build)");
    out.emplace_back("entityChunkStride = 0x78 (convention, unverified on your build)");
    out.emplace_back("boneEntryStride = 0x20 (convention, unverified on your build)");
    return out;
}

bool load_offsets(const std::string& path, Offsets& out, std::string& error)
{
    error.clear();
    out = Offsets{};

    // Structural conventions default to a usable value so the binary runs even
    // with an empty offsets.json. They are still unverified on your build.
    out.entityListChunkTable.assign(0x10);
    out.entityChunkStride.assign(0x78);
    out.boneEntryStride.assign(0x20);

    std::ifstream file(path, std::ios::binary);
    if (!file) {
        error = "offsets.json not found at '" + path + "' - every game-dependent feature stays gated";
        return false;
    }

    nlohmann::json root;
    try {
        file >> root;
    } catch (const std::exception& ex) {
        error = std::string("offsets.json parse error: ") + ex.what();
        return false;
    }

    if (!root.is_object()) {
        error = "offsets.json root is not an object";
        return false;
    }

    if (const auto it = root.find("build"); it != root.end() && it->is_string()) {
        out.build_label = it->get<std::string>();
    }

    take(root, "dwEntityList", out.dwEntityList);
    take(root, "dwLocalPlayerPawn", out.dwLocalPlayerPawn);
    take(root, "dwViewMatrix", out.dwViewMatrix);
    take(root, "entityListChunkTable", out.entityListChunkTable);
    take(root, "entityChunkStride", out.entityChunkStride);
    take(root, "boneEntryStride", out.boneEntryStride);
    take(root, "m_pGameSceneNode", out.m_pGameSceneNode);
    take(root, "m_modelState", out.m_modelState);
    take(root, "m_boneArray", out.m_boneArray);
    take(root, "m_bDormant", out.m_bDormant);
    take(root, "m_iHealth", out.m_iHealth);
    take(root, "m_iTeamNum", out.m_iTeamNum);
    take(root, "m_lifeState", out.m_lifeState);
    take(root, "m_vOldOrigin", out.m_vOldOrigin);
    take(root, "m_vecViewOffset", out.m_vecViewOffset);
    take(root, "m_hPlayerPawn", out.m_hPlayerPawn);
    take(root, "m_iszPlayerName", out.m_iszPlayerName);

    if (const auto it = root.find("bones"); it != root.end() && it->is_array()) {
        for (const auto& pair : *it) {
            if (!pair.is_array() || pair.size() != 2) continue;
            std::uint64_t a = 0;
            std::uint64_t b = 0;
            if (!parse_number(pair[0], a) || !parse_number(pair[1], b)) continue;
            if (a > 255 || b > 255) continue;
            out.bones.push_back(BonePair{ static_cast<int>(a), static_cast<int>(b) });
        }
    }

    if (out.entityChunkStride.value == 0 || out.entityChunkStride.value > 0x400) {
        error = "entityChunkStride out of plausible range - entity walk disabled";
        out.entityChunkStride = Off{};
        return false;
    }
    if (out.boneEntryStride.value == 0 || out.boneEntryStride.value > 0x100) {
        error = "boneEntryStride out of plausible range - skeleton disabled";
        out.boneEntryStride = Off{};
        return false;
    }

    return true;
}
