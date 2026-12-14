# cs2-esp — external overlay ESP

External, read-only. Reads `cs2.exe` with `PROCESS_VM_READ`, draws a transparent
click-through D3D11 + ImGui overlay over the CS2 client area. No injection, no
hooks, nothing written into the game.

Features: box, skeleton, health bar, name, distance, team filter, dormant filter,
INSERT menu (ESP / MISC / CONFIG) with JSON settings.

## Build

Windows 11, MSVC (VS 2022), x64, C++20. CMake 3.21+. Dependencies are fetched:
Dear ImGui v1.91.5, nlohmann/json v3.11.3.

```
cmake -B build -G "Visual Studio 17 2022" -A x64
cmake --build build --config Release
```

Binary: `build\Release\cs2_esp.exe`, with `offsets.json` copied next to it.
Run it elevated (OpenProcess on cs2.exe otherwise fails with code 5).
CS2 must be windowed or borderless fullscreen — exclusive fullscreen will not
composite an overlay.

Keys: `INSERT` menu, `END` quit.

## Offsets — nothing is filled in

`offsets.json` ships empty on purpose. No value in this repository came from a
dump of your build. Each key you leave out stays UNSET and gates exactly the
feature that needs it; the rest of the binary runs and tells you what is gated,
on the console at startup and in the CONFIG tab.

Three values carry an unverified structural default so the entity walk can run
at all: `entityListChunkTable = 0x10`, `entityChunkStride = 0x78`,
`boneEntryStride = 0x20`. Those are public Source 2 dumper convention, not
measured on your build. Confirm them in ReClass before trusting a box.

### What to fill in

| key | what it is |
|---|---|
| `dwEntityList` | client.dll RVA of the entity system pointer |
| `dwLocalPlayerPawn` | client.dll RVA of the local pawn pointer |
| `dwViewMatrix` | client.dll RVA of the 4x4 row-major view-projection |
| `m_hPlayerPawn` | CCSPlayerController field: handle to the pawn |
| `m_iszPlayerName` | CCSPlayerController field: inline `char[128]` |
| `m_iHealth`, `m_iTeamNum`, `m_lifeState` | C_CSPlayerPawn fields |
| `m_vOldOrigin` | C_CSPlayerPawn field: world position (feet) |
| `m_vecViewOffset` | C_CSPlayerPawn field: eye offset, used for box height |
| `m_pGameSceneNode` | C_BaseEntity field: scene node pointer |
| `m_modelState` | CGameSceneNode field: model state |
| `m_boneArray` | offset inside model state to the bone array |
| `m_bDormant` | CGameSceneNode field |
| `bones` | pairs of bone indices, e.g. `[[6,5],[5,4],[4,0]]` |

Accepted forms: `"0x1A2B3C0"` or decimal `27574208`.

### How to get them on the build you are running

1. **Schema fields** (`m_*`): CS2 exposes them through the schema system, so do
   not hardcode them blind — dump them. Run a current Source 2 schema dumper
   against the live client and take the field offsets for `C_CSPlayerPawn`,
   `CCSPlayerController`, `CGameSceneNode` and `CSkeletonInstance` from its
   output. Paste the numbers here with the build number in `build`.
2. **`dwViewMatrix`**: Cheat Engine, attach to cs2.exe, scan `float` for a value
   that changes every time you turn — easier path is to search client.dll for the
   matrix upload: break on the render call that writes 16 consecutive floats per
   frame, the base of that write is the matrix. Verify by stepping: `m[3][3]`
   stays near 1.0 while the first three rows swing with the camera.
3. **`dwEntityList`**: xref the string used by the entity system's assertion
   text, or take the RVA from a current dumper; verify by reading the pointer and
   checking that index 0 resolves to a non-null entity with a readable
   `CEntityIdentity`.
4. **`dwLocalPlayerPawn`**: verify by reading health at
   `local_pawn + m_iHealth` and watching it match your HUD.
5. **Bone indices**: dump the model's bone names from the skeleton instance and
   pick the pairs you want. Until `bones` is non-empty the skeleton checkbox
   stays disabled in the menu.

### Sanity checks before trusting anything on screen

- Console prints `client.dll <base> (<size> bytes)` — size under 1 MB means the
  module was caught mid-load; restart the tool.
- CONFIG tab lists every unset key. If `box` shows `off`, no box will ever draw.
- A view matrix that reads as all zeros is reported as
  `view matrix read failed or is zero` in the menu status line — wrong RVA or
  wrong build.
- Boxes that follow players but sit at the wrong height mean `m_vecViewOffset`
  or the fallback height is off, not a bad matrix.
- Boxes on nothing, or one box at the map origin, means the entity walk strides
  are wrong — go back to ReClass on `entityChunkStride`.
