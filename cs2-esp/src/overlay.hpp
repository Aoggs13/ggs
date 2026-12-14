#pragma once

#include <cstdint>
#include <string>

#define WIN32_LEAN_AND_MEAN
#include <Windows.h>

#include <d3d11.h>

// Transparent click-through layered window pinned to the CS2 client area.
// Input is only enabled while the menu is open, otherwise the game keeps focus.

class Overlay {
public:
    Overlay() = default;
    ~Overlay();

    Overlay(const Overlay&)            = delete;
    Overlay& operator=(const Overlay&) = delete;

    bool create(const wchar_t* target_title, std::string& error);
    void destroy();

    // Pumps messages, follows the target window. false means "quit".
    bool begin_frame();
    void end_frame();

    void set_input_enabled(bool enabled);
    bool input_enabled() const noexcept { return input_enabled_; }

    bool target_found() const noexcept { return target_ != nullptr; }
    bool target_foreground() const noexcept { return target_fg_; }
    int  width() const noexcept { return width_; }
    int  height() const noexcept { return height_; }
    HWND hwnd() const noexcept { return hwnd_; }

private:
    bool create_device();
    void destroy_device();
    bool create_rtv();
    void destroy_rtv();
    void follow_target();

    static LRESULT CALLBACK wnd_proc(HWND hwnd, UINT msg, WPARAM wparam, LPARAM lparam);

    HWND                    hwnd_    = nullptr;
    HWND                    target_  = nullptr;
    std::wstring            target_title_;
    ID3D11Device*           device_  = nullptr;
    ID3D11DeviceContext*    context_ = nullptr;
    IDXGISwapChain*         swap_    = nullptr;
    ID3D11RenderTargetView* rtv_     = nullptr;

    int  width_         = 0;
    int  height_        = 0;
    bool pending_resize_ = false;
    int  resize_w_      = 0;
    int  resize_h_      = 0;
    bool input_enabled_ = false;
    bool target_fg_     = false;
    bool quit_          = false;
    bool imgui_ready_   = false;
};
