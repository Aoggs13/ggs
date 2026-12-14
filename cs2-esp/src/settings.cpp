#include "settings.hpp"

#include <nlohmann/json.hpp>

#include <fstream>
#include <type_traits>

namespace {

nlohmann::json to_json(const Color4& c)
{
    return nlohmann::json::array({ c.r, c.g, c.b, c.a });
}

void from_json(const nlohmann::json& root, const char* key, Color4& c)
{
    const auto it = root.find(key);
    if (it == root.end() || !it->is_array() || it->size() != 4) return;
    for (const auto& v : *it) {
        if (!v.is_number()) return;
    }
    c.r = (*it)[0].get<float>();
    c.g = (*it)[1].get<float>();
    c.b = (*it)[2].get<float>();
    c.a = (*it)[3].get<float>();
}

template <typename T>
void from_json_scalar(const nlohmann::json& root, const char* key, T& dst)
{
    const auto it = root.find(key);
    if (it == root.end()) return;
    if constexpr (std::is_same_v<T, bool>) {
        if (it->is_boolean()) dst = it->get<bool>();
    } else {
        if (it->is_number()) dst = it->get<T>();
    }
}

} // namespace

bool save_settings(const std::string& path, const Settings& s, std::string& error)
{
    error.clear();
    nlohmann::json root;
    root["esp_enabled"]        = s.esp_enabled;
    root["draw_box"]           = s.draw_box;
    root["draw_skeleton"]      = s.draw_skeleton;
    root["draw_health"]        = s.draw_health;
    root["draw_name"]          = s.draw_name;
    root["draw_distance"]      = s.draw_distance;
    root["enemies_only"]       = s.enemies_only;
    root["skip_dormant"]       = s.skip_dormant;
    root["max_distance_m"]     = s.max_distance_m;
    root["box_thickness"]      = s.box_thickness;
    root["skeleton_thickness"] = s.skeleton_thickness;
    root["box_width_ratio"]    = s.box_width_ratio;
    root["fallback_height"]    = s.fallback_height;
    root["target_fps"]         = s.target_fps;
    root["enemy_color"]        = to_json(s.enemy_color);
    root["team_color"]         = to_json(s.team_color);
    root["text_color"]         = to_json(s.text_color);

    std::ofstream file(path, std::ios::binary | std::ios::trunc);
    if (!file) {
        error = "cannot open '" + path + "' for writing";
        return false;
    }
    file << root.dump(4);
    if (!file) {
        error = "write to '" + path + "' failed";
        return false;
    }
    return true;
}

bool load_settings(const std::string& path, Settings& s, std::string& error)
{
    error.clear();
    std::ifstream file(path, std::ios::binary);
    if (!file) {
        error = "no settings file at '" + path + "' - using defaults";
        return false;
    }

    nlohmann::json root;
    try {
        file >> root;
    } catch (const std::exception& ex) {
        error = std::string("settings parse error: ") + ex.what();
        return false;
    }
    if (!root.is_object()) {
        error = "settings root is not an object";
        return false;
    }

    from_json_scalar(root, "esp_enabled", s.esp_enabled);
    from_json_scalar(root, "draw_box", s.draw_box);
    from_json_scalar(root, "draw_skeleton", s.draw_skeleton);
    from_json_scalar(root, "draw_health", s.draw_health);
    from_json_scalar(root, "draw_name", s.draw_name);
    from_json_scalar(root, "draw_distance", s.draw_distance);
    from_json_scalar(root, "enemies_only", s.enemies_only);
    from_json_scalar(root, "skip_dormant", s.skip_dormant);
    from_json_scalar(root, "max_distance_m", s.max_distance_m);
    from_json_scalar(root, "box_thickness", s.box_thickness);
    from_json_scalar(root, "skeleton_thickness", s.skeleton_thickness);
    from_json_scalar(root, "box_width_ratio", s.box_width_ratio);
    from_json_scalar(root, "fallback_height", s.fallback_height);
    from_json_scalar(root, "target_fps", s.target_fps);
    from_json(root, "enemy_color", s.enemy_color);
    from_json(root, "team_color", s.team_color);
    from_json(root, "text_color", s.text_color);

    if (s.target_fps < 30) s.target_fps = 30;
    if (s.target_fps > 1000) s.target_fps = 1000;
    if (s.box_width_ratio < 0.05f) s.box_width_ratio = 0.05f;
    if (s.box_width_ratio > 2.0f) s.box_width_ratio = 2.0f;
    if (s.fallback_height < 1.0f) s.fallback_height = 1.0f;

    return true;
}
