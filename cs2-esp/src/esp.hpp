#pragma once

#include "game.hpp"
#include "offsets.hpp"
#include "settings.hpp"

#include <string>
#include <vector>

struct MenuStatus {
    std::string process_state;
    std::string client_module;
    std::string frame_note;
    int         player_count = 0;
    float       fps          = 0.0f;
};

void draw_esp(const Snapshot& snap,
              const Settings& settings,
              const std::vector<BonePair>& bones,
              int screen_w,
              int screen_h);

// Returns false when the user asked to quit from the menu.
bool draw_menu(Settings& settings,
               const Offsets& offsets,
               const MenuStatus& status,
               const std::string& settings_path,
               std::string& toast);
