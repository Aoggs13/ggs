#include "overlay.hpp"

#include <dwmapi.h>

#include "imgui.h"
#include "backends/imgui_impl_dx11.h"
#include "backends/imgui_impl_win32.h"

extern IMGUI_IMPL_API LRESULT ImGui_ImplWin32_WndProcHandler(HWND hWnd, UINT msg, WPARAM wParam, LPARAM lParam);

namespace {
constexpr wchar_t kClassName[] = L"kuroko_overlay_cls";
Overlay* g_overlay = nullptr;
}

Overlay::~Overlay()
{
    destroy();
}

LRESULT CALLBACK Overlay::wnd_proc(HWND hwnd, UINT msg, WPARAM wparam, LPARAM lparam)
{
    if (g_overlay && g_overlay->imgui_ready_ && ImGui_ImplWin32_WndProcHandler(hwnd, msg, wparam, lparam)) {
        return 1;
    }

    switch (msg) {
    case WM_SIZE:
        if (g_overlay && wparam != SIZE_MINIMIZED) {
            g_overlay->resize_w_       = LOWORD(lparam);
            g_overlay->resize_h_       = HIWORD(lparam);
            g_overlay->pending_resize_ = true;
        }
        return 0;
    case WM_DESTROY:
        if (g_overlay) g_overlay->quit_ = true;
        ::PostQuitMessage(0);
        return 0;
    case WM_NCHITTEST:
        return HTCLIENT;
    default:
        break;
    }
    return ::DefWindowProcW(hwnd, msg, wparam, lparam);
}

bool Overlay::create(const wchar_t* target_title, std::string& error)
{
    error.clear();
    g_overlay     = this;
    target_title_ = target_title ? target_title : L"";

    WNDCLASSEXW wc{};
    wc.cbSize        = sizeof(wc);
    wc.style         = CS_HREDRAW | CS_VREDRAW;
    wc.lpfnWndProc   = &Overlay::wnd_proc;
    wc.hInstance     = ::GetModuleHandleW(nullptr);
    wc.hCursor       = ::LoadCursorW(nullptr, IDC_ARROW);
    wc.hbrBackground = nullptr;
    wc.lpszClassName = kClassName;
    if (!::RegisterClassExW(&wc) && ::GetLastError() != ERROR_CLASS_ALREADY_EXISTS) {
        error = "RegisterClassExW failed";
        return false;
    }

    const int screen_w = ::GetSystemMetrics(SM_CXSCREEN);
    const int screen_h = ::GetSystemMetrics(SM_CYSCREEN);

    hwnd_ = ::CreateWindowExW(WS_EX_TOPMOST | WS_EX_LAYERED | WS_EX_TRANSPARENT | WS_EX_TOOLWINDOW | WS_EX_NOACTIVATE,
                              kClassName,
                              L"kuroko overlay",
                              WS_POPUP,
                              0, 0, screen_w, screen_h,
                              nullptr, nullptr, wc.hInstance, nullptr);
    if (!hwnd_) {
        error = "CreateWindowExW failed";
        destroy();
        return false;
    }

    ::SetLayeredWindowAttributes(hwnd_, 0, 255, LWA_ALPHA);

    const MARGINS margins{ -1, -1, -1, -1 };
    ::DwmExtendFrameIntoClientArea(hwnd_, &margins);

    width_  = screen_w;
    height_ = screen_h;

    if (!create_device()) {
        error = "D3D11CreateDeviceAndSwapChain failed";
        destroy();
        return false;
    }
    if (!create_rtv()) {
        error = "render target creation failed";
        destroy();
        return false;
    }

    IMGUI_CHECKVERSION();
    ImGui::CreateContext();
    ImGuiIO& io = ImGui::GetIO();
    io.IniFilename = nullptr;
    io.ConfigFlags |= ImGuiConfigFlags_NoMouseCursorChange;
    ImGui::StyleColorsDark();
    ImGui::GetStyle().WindowRounding = 4.0f;

    if (!ImGui_ImplWin32_Init(hwnd_)) {
        error = "ImGui_ImplWin32_Init failed";
        destroy();
        return false;
    }
    if (!ImGui_ImplDX11_Init(device_, context_)) {
        error = "ImGui_ImplDX11_Init failed";
        destroy();
        return false;
    }
    imgui_ready_ = true;

    ::ShowWindow(hwnd_, SW_SHOWNOACTIVATE);
    ::UpdateWindow(hwnd_);
    return true;
}

bool Overlay::create_device()
{
    DXGI_SWAP_CHAIN_DESC desc{};
    desc.BufferCount                        = 2;
    desc.BufferDesc.Width                   = 0;
    desc.BufferDesc.Height                  = 0;
    desc.BufferDesc.Format                  = DXGI_FORMAT_R8G8B8A8_UNORM;
    desc.BufferDesc.RefreshRate.Numerator   = 0;
    desc.BufferDesc.RefreshRate.Denominator = 1;
    desc.BufferUsage                        = DXGI_USAGE_RENDER_TARGET_OUTPUT;
    desc.OutputWindow                       = hwnd_;
    desc.SampleDesc.Count                   = 1;
    desc.SampleDesc.Quality                 = 0;
    desc.Windowed                           = TRUE;
    desc.SwapEffect                         = DXGI_SWAP_EFFECT_DISCARD;
    desc.Flags                              = 0;

    const D3D_FEATURE_LEVEL wanted[] = { D3D_FEATURE_LEVEL_11_0, D3D_FEATURE_LEVEL_10_0 };
    D3D_FEATURE_LEVEL got            = D3D_FEATURE_LEVEL_11_0;

    const HRESULT hr = ::D3D11CreateDeviceAndSwapChain(nullptr,
                                                       D3D_DRIVER_TYPE_HARDWARE,
                                                       nullptr,
                                                       0,
                                                       wanted,
                                                       static_cast<UINT>(sizeof(wanted) / sizeof(wanted[0])),
                                                       D3D11_SDK_VERSION,
                                                       &desc,
                                                       &swap_,
                                                       &device_,
                                                       &got,
                                                       &context_);
    return SUCCEEDED(hr) && swap_ != nullptr && device_ != nullptr && context_ != nullptr;
}

void Overlay::destroy_device()
{
    destroy_rtv();
    if (swap_)    { swap_->Release();    swap_ = nullptr; }
    if (context_) { context_->Release(); context_ = nullptr; }
    if (device_)  { device_->Release();  device_ = nullptr; }
}

bool Overlay::create_rtv()
{
    if (!swap_ || !device_) return false;
    ID3D11Texture2D* back = nullptr;
    if (FAILED(swap_->GetBuffer(0, IID_PPV_ARGS(&back))) || back == nullptr) return false;
    const HRESULT hr = device_->CreateRenderTargetView(back, nullptr, &rtv_);
    back->Release();
    return SUCCEEDED(hr) && rtv_ != nullptr;
}

void Overlay::destroy_rtv()
{
    if (rtv_) { rtv_->Release(); rtv_ = nullptr; }
}

void Overlay::destroy()
{
    if (imgui_ready_) {
        ImGui_ImplDX11_Shutdown();
        ImGui_ImplWin32_Shutdown();
        ImGui::DestroyContext();
        imgui_ready_ = false;
    }
    destroy_device();
    if (hwnd_) {
        ::DestroyWindow(hwnd_);
        hwnd_ = nullptr;
    }
    ::UnregisterClassW(kClassName, ::GetModuleHandleW(nullptr));
    if (g_overlay == this) g_overlay = nullptr;
}

void Overlay::set_input_enabled(bool enabled)
{
    if (!hwnd_ || enabled == input_enabled_) return;
    input_enabled_ = enabled;

    LONG_PTR style = ::GetWindowLongPtrW(hwnd_, GWL_EXSTYLE);
    if (enabled) {
        style &= ~static_cast<LONG_PTR>(WS_EX_TRANSPARENT);
        style &= ~static_cast<LONG_PTR>(WS_EX_NOACTIVATE);
        ::SetWindowLongPtrW(hwnd_, GWL_EXSTYLE, style);
        ::SetForegroundWindow(hwnd_);
    } else {
        style |= static_cast<LONG_PTR>(WS_EX_TRANSPARENT);
        style |= static_cast<LONG_PTR>(WS_EX_NOACTIVATE);
        ::SetWindowLongPtrW(hwnd_, GWL_EXSTYLE, style);
        if (target_) ::SetForegroundWindow(target_);
    }
}

void Overlay::follow_target()
{
    if (!target_ || !::IsWindow(target_)) {
        target_ = ::FindWindowW(nullptr, target_title_.c_str());
    }
    if (!target_) {
        target_fg_ = false;
        return;
    }

    target_fg_ = (::GetForegroundWindow() == target_) || (input_enabled_ && ::GetForegroundWindow() == hwnd_);

    RECT client{};
    if (!::GetClientRect(target_, &client)) return;

    POINT top_left{ client.left, client.top };
    if (!::ClientToScreen(target_, &top_left)) return;

    const int w = client.right - client.left;
    const int h = client.bottom - client.top;
    if (w <= 0 || h <= 0) return;

    RECT self{};
    ::GetWindowRect(hwnd_, &self);
    if (self.left != top_left.x || self.top != top_left.y || (self.right - self.left) != w
        || (self.bottom - self.top) != h) {
        ::SetWindowPos(hwnd_, HWND_TOPMOST, top_left.x, top_left.y, w, h,
                       SWP_NOACTIVATE | SWP_NOREDRAW);
    }
}

bool Overlay::begin_frame()
{
    MSG msg{};
    while (::PeekMessageW(&msg, nullptr, 0, 0, PM_REMOVE)) {
        ::TranslateMessage(&msg);
        ::DispatchMessageW(&msg);
        if (msg.message == WM_QUIT) quit_ = true;
    }
    if (quit_) return false;

    follow_target();

    if (pending_resize_ && swap_) {
        destroy_rtv();
        swap_->ResizeBuffers(0,
                             static_cast<UINT>(resize_w_),
                             static_cast<UINT>(resize_h_),
                             DXGI_FORMAT_UNKNOWN,
                             0);
        if (!create_rtv()) {
            quit_ = true;
            return false;
        }
        width_          = resize_w_;
        height_         = resize_h_;
        pending_resize_ = false;
    }

    ImGui_ImplDX11_NewFrame();
    ImGui_ImplWin32_NewFrame();
    ImGui::NewFrame();
    return true;
}

void Overlay::end_frame()
{
    ImGui::Render();

    const float clear[4] = { 0.0f, 0.0f, 0.0f, 0.0f };
    context_->OMSetRenderTargets(1, &rtv_, nullptr);
    context_->ClearRenderTargetView(rtv_, clear);
    ImGui_ImplDX11_RenderDrawData(ImGui::GetDrawData());

    swap_->Present(1, 0);
}
