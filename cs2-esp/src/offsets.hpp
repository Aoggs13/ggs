#pragma once

#include <cstdint>
#include <string>
#include <vector>

// Every game value in this project is BUILD-DEPENDENT and none of it ships
// with a real number. Nothing here came from a dump of your build. Values are
// loaded from offsets.json at runtime.
//
// `Off::set == false` means UNSET and gates the feature that needs it; a real
// 0x0 offset is representable and stays distinct from unset.
//
// Provenance belongs beside the value in offsets.json, e.g.
//   "dwEntityList": "0x1A2B3C0"   // [rva | build 1.40.x.x | dump 2026-12-14 | verified live]

struct Off {
    std::uint64_t value = 0;
    bool          set   = false;

    constexpr operator std::uint64_t() const noexcept { return value; }
    constexpr bool has() const noexcept { return set; }
    void assign(std::uint64_t v) noexcept { value = v; set = true; }
};

struct BonePair {
    int a = 0;
    int b = 0;
};

struct Offsets {
    std::string build_label = "<unset>";

    // ---- client.dll RVAs (unknown tier: must come from your dump) -------
    Off dwEntityList;
    Off dwLocalPlayerPawn;
    Off dwViewMatrix;

    // ---- entity-list / bone-array arithmetic ----------------------------
    // [unverified | public Source 2 dumper convention, NOT from your build |
    //  confirm the strides in ReClass before trusting any box you see]
    Off entityListChunkTable;   // default 0x10 : first chunk pointer in CEntitySystem
    Off entityChunkStride;      // default 0x78 : bytes per CEntityIdentity entry
    Off boneEntryStride;        // default 0x20 : bytes per bone (pos f32x3 + quat + scale)

    // ---- CEntityInstance / CGameSceneNode / CSkeletonInstance -----------
    Off m_pGameSceneNode;
    Off m_modelState;           // relative to CGameSceneNode
    Off m_boneArray;            // relative to m_modelState
    Off m_bDormant;             // relative to CGameSceneNode

    // ---- C_CSPlayerPawn --------------------------------------------------
    Off m_iHealth;
    Off m_iTeamNum;
    Off m_lifeState;
    Off m_vOldOrigin;
    Off m_vecViewOffset;

    // ---- CCSPlayerController --------------------------------------------
    Off m_hPlayerPawn;
    Off m_iszPlayerName;        // inline char[128]

    // ---- skeleton bone indices (model-dependent, not an RVA) -------------
    std::vector<BonePair> bones;

    bool entity_walk_ready() const;
    bool box_ready() const;
    bool health_ready() const;
    bool name_ready() const;
    bool skeleton_ready() const;
    bool dormant_ready() const;
    bool view_offset_ready() const;

    std::vector<std::string> missing() const;
    std::vector<std::string> unverified_defaults() const;
};

bool load_offsets(const std::string& path, Offsets& out, std::string& error);
