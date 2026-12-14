#pragma once

#include <string>

struct Color4 {
    float r = 1.0f;
    float g = 1.0f;
    float b = 1.0f;
    float a = 1.0f;
};

struct Settings {
    bool esp_enabled   = true;
    bool draw_box      = true;
    bool draw_skeleton = false;   // also needs bone pairs in offsets.json
    bool draw_health   = true;
    bool draw_name     = true;
    bool draw_distance = true;
    bool enemies_only  = true;
    bool skip_dormant  = true;

    float max_distance_m   = 120.0f;
    float box_thickness    = 1.5f;
    float skeleton_thickness = 1.5f;
    float box_width_ratio  = 0.38f;   // cosmetic: box width as a fraction of its height
    float fallback_height  = 72.0f;   // world units head-above-origin when m_vecViewOffset is unset

    Color4 enemy_color{ 1.0f, 0.30f, 0.32f, 1.0f };
    Color4 team_color { 0.35f, 0.70f, 1.0f, 1.0f };
    Color4 text_color { 1.0f, 1.0f, 1.0f, 1.0f };

    int   target_fps = 144;
};

bool save_settings(const std::string& path, const Settings& s, std::string& error);
bool load_settings(const std::string& path, Settings& s, std::string& error);
