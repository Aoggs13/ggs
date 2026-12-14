#include "esp.hpp"

#include "imgui.h"

#include <algorithm>
#include <cstdio>
#include <cstddef>

namespace {

ImU32 to_u32(const Color4& c)
{
    return ImGui::GetColorU32(ImVec4(c.r, c.g, c.b, c.a));
}

void text_centered(ImDrawList* list, float cx, float y, ImU32 color, const char* text)
{
    const ImVec2 size = ImGui::CalcTextSize(text);
    const ImVec2 pos(cx - size.x * 0.5f, y);
    list->AddText(ImVec2(pos.x + 1.0f, pos.y + 1.0f), IM_COL32(0, 0, 0, 200), text);
    list->AddText(pos, color, text);
}

void draw_health_bar(ImDrawList* list, float left, float top, float bottom, int health)
{
    const float clamped = static_cast<float>(std::clamp(health, 0, 100)) / 100.0f;
    const float x0      = left - 6.0f;
    const float x1      = left - 2.0f;
    const float h       = bottom - top;
    if (h <= 1.0f) return;

    list->AddRectFilled(ImVec2(x0 - 1.0f, top - 1.0f), ImVec2(x1 + 1.0f, bottom + 1.0f), IM_COL32(0, 0, 0, 190));

    const float fill_top = bottom - h * clamped;
    const ImU32 color    = IM_COL32(static_cast<int>(255 * (1.0f - clamped)),
                                    static_cast<int>(255 * clamped),
                                    40,
                                    230);
    list->AddRectFilled(ImVec2(x0, fill_top), ImVec2(x1, bottom), color);
}

} // namespace

void draw_esp(const Snapshot& snap,
              const Settings& settings,
              const std::vector<BonePair>& bones,
              int screen_w,
              int screen_h)
{
    if (!settings.esp_enabled || !snap.valid) return;
    if (screen_w <= 0 || screen_h <= 0) return;

    ImDrawList* list = ImGui::GetBackgroundDrawList();
    if (!list) return;

    for (const PlayerView& pv : snap.players) {
        Vec2 head_screen{};
        Vec2 feet_screen{};
        if (!world_to_screen(snap.vp, pv.head, screen_w, screen_h, head_screen)) continue;
        if (!world_to_screen(snap.vp, pv.origin, screen_w, screen_h, feet_screen)) continue;

        const float height = feet_screen.y - head_screen.y;
        if (height <= 2.0f || height > static_cast<float>(screen_h) * 4.0f) continue;

        const float width = height * settings.box_width_ratio;
        const float left  = head_screen.x - width * 0.5f;
        const float right = head_screen.x + width * 0.5f;
        const float top   = head_screen.y;
        const float bot   = feet_screen.y;

        const ImU32 color = to_u32(pv.enemy ? settings.enemy_color : settings.team_color);
        const ImU32 text  = to_u32(settings.text_color);

        if (settings.draw_box) {
            list->AddRect(ImVec2(left - 1.0f, top - 1.0f), ImVec2(right + 1.0f, bot + 1.0f),
                          IM_COL32(0, 0, 0, 190), 0.0f, 0, settings.box_thickness + 2.0f);
            list->AddRect(ImVec2(left, top), ImVec2(right, bot), color, 0.0f, 0, settings.box_thickness);
        }

        if (settings.draw_health) {
            draw_health_bar(list, left, top, bot, pv.health);
        }

        if (settings.draw_name && !pv.name.empty()) {
            text_centered(list, head_screen.x, top - ImGui::GetTextLineHeight() - 2.0f, text, pv.name.c_str());
        }

        if (settings.draw_distance && snap.have_local) {
            char buffer[32];
            std::snprintf(buffer, sizeof(buffer), "%.0fm", pv.distance_m);
            text_centered(list, head_screen.x, bot + 2.0f, text, buffer);
        }

        if (settings.draw_skeleton && pv.has_bones && !bones.empty()) {
            for (const BonePair& pair : bones) {
                if (pair.a < 0 || pair.b < 0) continue;
                if (static_cast<std::size_t>(pair.a) >= pv.bones.size()) continue;
                if (static_cast<std::size_t>(pair.b) >= pv.bones.size()) continue;

                Vec2 from{};
                Vec2 to{};
                if (!world_to_screen(snap.vp, pv.bones[static_cast<std::size_t>(pair.a)], screen_w, screen_h, from)) continue;
                if (!world_to_screen(snap.vp, pv.bones[static_cast<std::size_t>(pair.b)], screen_w, screen_h, to)) continue;

                list->AddLine(ImVec2(from.x, from.y), ImVec2(to.x, to.y), color, settings.skeleton_thickness);
            }
        }
    }
}

bool draw_menu(Settings& settings,
               const Offsets& offsets,
               const MenuStatus& status,
               const std::string& settings_path,
               std::string& toast)
{
    bool keep_running = true;

    ImGui::SetNextWindowSize(ImVec2(420.0f, 430.0f), ImGuiCond_FirstUseEver);
    ImGui::SetNextWindowPos(ImVec2(80.0f, 80.0f), ImGuiCond_FirstUseEver);
    if (!ImGui::Begin("kuroko // cs2 esp", nullptr, ImGuiWindowFlags_NoCollapse)) {
        ImGui::End();
        return keep_running;
    }

    ImGui::Text("%s | %s | %d players | %.0f fps",
                status.process_state.c_str(),
                status.client_module.c_str(),
                status.player_count,
                status.fps);
    if (!status.frame_note.empty()) {
        ImGui::TextColored(ImVec4(1.0f, 0.75f, 0.25f, 1.0f), "%s", status.frame_note.c_str());
    }
    ImGui::Separator();

    if (ImGui::BeginTabBar("tabs")) {
        if (ImGui::BeginTabItem("ESP")) {
            ImGui::Checkbox("master switch", &settings.esp_enabled);
            ImGui::Checkbox("box", &settings.draw_box);

            const bool skeleton_available = offsets.skeleton_ready();
            if (!skeleton_available) ImGui::BeginDisabled();
            ImGui::Checkbox("skeleton", &settings.draw_skeleton);
            if (!skeleton_available) {
                ImGui::EndDisabled();
                ImGui::SameLine();
                ImGui::TextColored(ImVec4(1.0f, 0.4f, 0.4f, 1.0f), "gated: bone offsets unset");
            }

            const bool health_available = offsets.health_ready();
            if (!health_available) ImGui::BeginDisabled();
            ImGui::Checkbox("health bar", &settings.draw_health);
            if (!health_available) {
                ImGui::EndDisabled();
                ImGui::SameLine();
                ImGui::TextColored(ImVec4(1.0f, 0.4f, 0.4f, 1.0f), "gated: m_iHealth unset");
            }

            const bool name_available = offsets.name_ready();
            if (!name_available) ImGui::BeginDisabled();
            ImGui::Checkbox("name", &settings.draw_name);
            if (!name_available) {
                ImGui::EndDisabled();
                ImGui::SameLine();
                ImGui::TextColored(ImVec4(1.0f, 0.4f, 0.4f, 1.0f), "gated: m_iszPlayerName unset");
            }

            ImGui::Checkbox("distance", &settings.draw_distance);
            ImGui::SliderFloat("max distance (m)", &settings.max_distance_m, 5.0f, 300.0f, "%.0f");
            ImGui::SliderFloat("box thickness", &settings.box_thickness, 0.5f, 4.0f, "%.1f");
            ImGui::SliderFloat("box width ratio", &settings.box_width_ratio, 0.10f, 1.0f, "%.2f");
            ImGui::ColorEdit4("enemy color", &settings.enemy_color.r);
            ImGui::ColorEdit4("team color", &settings.team_color.r);
            ImGui::ColorEdit4("text color", &settings.text_color.r);
            ImGui::EndTabItem();
        }

        if (ImGui::BeginTabItem("MISC")) {
            ImGui::Checkbox("enemies only", &settings.enemies_only);

            const bool dormant_available = offsets.dormant_ready();
            if (!dormant_available) ImGui::BeginDisabled();
            ImGui::Checkbox("skip dormant", &settings.skip_dormant);
            if (!dormant_available) {
                ImGui::EndDisabled();
                ImGui::SameLine();
                ImGui::TextColored(ImVec4(1.0f, 0.4f, 0.4f, 1.0f), "gated: m_bDormant unset");
            }

            ImGui::SliderFloat("fallback player height", &settings.fallback_height, 32.0f, 96.0f, "%.0f units");
            ImGui::SliderInt("target fps", &settings.target_fps, 30, 360);
            ImGui::Separator();
            if (ImGui::Button("quit (END)")) keep_running = false;
            ImGui::EndTabItem();
        }

        if (ImGui::BeginTabItem("CONFIG")) {
            ImGui::Text("build label: %s", offsets.build_label.c_str());
            ImGui::Spacing();

            if (ImGui::Button("save settings")) {
                std::string error;
                toast = save_settings(settings_path, settings, error) ? "settings saved" : error;
            }
            ImGui::SameLine();
            if (ImGui::Button("load settings")) {
                std::string error;
                toast = load_settings(settings_path, settings, error) ? "settings loaded" : error;
            }
            if (!toast.empty()) {
                ImGui::TextColored(ImVec4(0.6f, 0.9f, 0.6f, 1.0f), "%s", toast.c_str());
            }

            ImGui::Separator();
            ImGui::TextUnformatted("offsets.json - unset values gate their feature:");
            const std::vector<std::string> missing = offsets.missing();
            if (missing.empty()) {
                ImGui::TextColored(ImVec4(0.5f, 1.0f, 0.5f, 1.0f), "all offsets present");
            } else {
                ImGui::BeginChild("missing", ImVec2(0.0f, 120.0f), ImGuiChildFlags_Border);
                for (const std::string& name : missing) {
                    ImGui::TextColored(ImVec4(1.0f, 0.45f, 0.45f, 1.0f), "unset: %s", name.c_str());
                }
                ImGui::EndChild();
            }

            ImGui::TextUnformatted("structural defaults (unverified on your build):");
            for (const std::string& line : offsets.unverified_defaults()) {
                ImGui::BulletText("%s", line.c_str());
            }
            ImGui::EndTabItem();
        }

        ImGui::EndTabBar();
    }

    ImGui::End();
    return keep_running;
}
