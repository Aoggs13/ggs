#include "esp.hpp"
#include "game.hpp"
#include "offsets.hpp"
#include "overlay.hpp"
#include "process.hpp"
#include "settings.hpp"

#include "imgui.h"

#include <chrono>
#include <cstdio>
#include <string>
#include <thread>

namespace {

constexpr wchar_t kProcessName[] = L"cs2.exe";
constexpr wchar_t kWindowTitle[] = L"Counter-Strike 2";
constexpr char    kOffsetsFile[] = "offsets.json";
constexpr char    kSettingsFile[] = "settings.json";

bool key_pressed_edge(int vk, bool& previous)
{
    const bool down = (::GetAsyncKeyState(vk) & 0x8000) != 0;
    const bool edge = down && !previous;
    previous        = down;
    return edge;
}

void print_offset_report(const Offsets& offsets, const std::string& load_error)
{
    std::printf("[offsets] file: %s\n", kOffsetsFile);
    std::printf("[offsets] build label: %s\n", offsets.build_label.c_str());
    if (!load_error.empty()) {
        std::printf("[offsets] %s\n", load_error.c_str());
    }

    const std::vector<std::string> missing = offsets.missing();
    if (missing.empty()) {
        std::printf("[offsets] all required values present\n");
    } else {
        for (const std::string& name : missing) {
            std::printf("[offsets] UNSET -> %s (feature gated)\n", name.c_str());
        }
    }
    for (const std::string& line : offsets.unverified_defaults()) {
        std::printf("[offsets] %s\n", line.c_str());
    }

    std::printf("[gates] box=%s health=%s name=%s skeleton=%s dormant=%s\n",
                offsets.box_ready() ? "on" : "off",
                offsets.health_ready() ? "on" : "off",
                offsets.name_ready() ? "on" : "off",
                offsets.skeleton_ready() ? "on" : "off",
                offsets.dormant_ready() ? "on" : "off");
}

} // namespace

int main()
{
    ::SetProcessDPIAware();
    std::printf("kuroko // cs2 external esp\n");
    std::printf("INSERT = menu, END = quit\n\n");

    Offsets     offsets{};
    std::string offsets_error;
    load_offsets(kOffsetsFile, offsets, offsets_error);
    print_offset_report(offsets, offsets_error);

    Settings    settings{};
    std::string settings_error;
    if (!load_settings(kSettingsFile, settings, settings_error)) {
        std::printf("[settings] %s\n", settings_error.c_str());
    }
    if (!offsets.skeleton_ready()) settings.draw_skeleton = false;
    if (!offsets.health_ready())   settings.draw_health = false;
    if (!offsets.name_ready())     settings.draw_name = false;
    if (!offsets.dormant_ready())  settings.skip_dormant = false;

    Process     process;
    std::string process_error;
    std::printf("\n[process] waiting for cs2.exe ...\n");
    while (!process.attach(kProcessName, process_error)) {
        std::printf("[process] %s\n", process_error.c_str());
        std::this_thread::sleep_for(std::chrono::seconds(2));
    }
    std::printf("[process] attached pid %u, client.dll %016llX (%llu bytes)\n",
                process.pid(),
                static_cast<unsigned long long>(process.client().base),
                static_cast<unsigned long long>(process.client().size));

    Overlay     overlay;
    std::string overlay_error;
    if (!overlay.create(kWindowTitle, overlay_error)) {
        std::printf("[overlay] %s\n", overlay_error.c_str());
        return 1;
    }
    std::printf("[overlay] up. CS2 must run windowed or borderless fullscreen.\n");

    GameReader reader(process, offsets);
    Snapshot   snapshot{};

    bool menu_open     = false;
    bool insert_state  = false;
    bool end_state     = false;
    bool running       = true;
    std::string toast;

    auto last_frame = std::chrono::steady_clock::now();
    float fps       = 0.0f;

    while (running) {
        if (key_pressed_edge(VK_INSERT, insert_state)) {
            menu_open = !menu_open;
            overlay.set_input_enabled(menu_open);
        }
        if (key_pressed_edge(VK_END, end_state)) {
            running = false;
        }

        if (!process.alive()) {
            std::printf("[process] cs2.exe exited\n");
            break;
        }

        if (!overlay.begin_frame()) break;

        if (overlay.target_found() && (overlay.target_foreground() || menu_open)) {
            reader.update(settings, snapshot);
            draw_esp(snapshot, settings, offsets.bones, overlay.width(), overlay.height());
        } else {
            snapshot = Snapshot{};
        }

        if (menu_open) {
            MenuStatus status{};
            status.process_state = process.alive() ? "cs2.exe attached" : "detached";
            char module_line[64];
            std::snprintf(module_line, sizeof(module_line), "client.dll %016llX",
                          static_cast<unsigned long long>(process.client().base));
            status.client_module = module_line;
            status.frame_note    = snapshot.note.empty() ? reader.last_error() : snapshot.note;
            status.player_count  = static_cast<int>(snapshot.players.size());
            status.fps           = fps;

            if (!draw_menu(settings, offsets, status, kSettingsFile, toast)) {
                running = false;
            }
        }

        overlay.end_frame();

        const auto now     = std::chrono::steady_clock::now();
        const auto elapsed = std::chrono::duration_cast<std::chrono::microseconds>(now - last_frame).count();
        last_frame         = now;
        if (elapsed > 0) {
            const float instant = 1000000.0f / static_cast<float>(elapsed);
            fps                 = (fps == 0.0f) ? instant : (fps * 0.9f + instant * 0.1f);
        }

        const int budget_us = 1000000 / (settings.target_fps > 0 ? settings.target_fps : 144);
        if (elapsed < budget_us) {
            std::this_thread::sleep_for(std::chrono::microseconds(budget_us - elapsed));
        }
    }

    overlay.destroy();
    process.detach();
    std::printf("[exit] clean\n");
    return 0;
}
