#include "process.hpp"

#include <TlHelp32.h>

#include <algorithm>
#include <cwchar>
#include <type_traits>
#include <vector>

namespace {
constexpr std::uint64_t kMinUserVa = 0x10000ull;
constexpr std::uint64_t kMaxUserVa = 0x7FFFFFFFFFFFull;
}

Process::~Process()
{
    detach();
}

void Process::detach()
{
    if (handle_) {
        ::CloseHandle(handle_);
        handle_ = nullptr;
    }
    pid_    = 0;
    client_ = ModuleInfoLite{};
    engine_ = ModuleInfoLite{};
}

bool Process::alive() const
{
    if (!handle_) return false;
    DWORD code = 0;
    if (!::GetExitCodeProcess(handle_, &code)) return false;
    return code == STILL_ACTIVE;
}

bool Process::plausible_pointer(std::uint64_t address) noexcept
{
    return address >= kMinUserVa && address < kMaxUserVa;
}

bool Process::in_client(std::uint64_t address, std::uint64_t span) const noexcept
{
    if (!client_.valid()) return false;
    if (span == 0) return false;
    if (address < client_.base) return false;
    const std::uint64_t end = client_.base + client_.size;
    if (address > end) return false;
    return (address + span) <= end;
}

bool Process::attach(const wchar_t* exe_name, std::string& error)
{
    error.clear();
    detach();

    HANDLE snap = ::CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0);
    if (snap == INVALID_HANDLE_VALUE) {
        error = "CreateToolhelp32Snapshot(process) failed";
        return false;
    }

    PROCESSENTRY32W entry{};
    entry.dwSize = sizeof(entry);
    DWORD found = 0;
    if (::Process32FirstW(snap, &entry)) {
        do {
            if (_wcsicmp(entry.szExeFile, exe_name) == 0) {
                found = entry.th32ProcessID;
                break;
            }
        } while (::Process32NextW(snap, &entry));
    }
    ::CloseHandle(snap);

    if (found == 0) {
        error = "process not running";
        return false;
    }

    handle_ = ::OpenProcess(PROCESS_VM_READ | PROCESS_QUERY_LIMITED_INFORMATION, FALSE, found);
    if (!handle_) {
        error = "OpenProcess failed (code " + std::to_string(::GetLastError()) + ") - run this elevated";
        return false;
    }
    pid_ = static_cast<std::uint32_t>(found);

    if (!resolve_module(L"client.dll", client_) || !client_.valid()) {
        error = "client.dll not mapped yet";
        detach();
        return false;
    }
    if (!resolve_module(L"engine2.dll", engine_) || !engine_.valid()) {
        error = "engine2.dll not mapped yet";
        detach();
        return false;
    }
    if (client_.size < 0x100000ull) {
        error = "client.dll size implausible (" + std::to_string(client_.size) + " bytes)";
        detach();
        return false;
    }

    return true;
}

bool Process::resolve_module(const wchar_t* name, ModuleInfoLite& out) const
{
    out = ModuleInfoLite{};
    if (pid_ == 0) return false;

    HANDLE snap = INVALID_HANDLE_VALUE;
    for (int attempt = 0; attempt < 8; ++attempt) {
        snap = ::CreateToolhelp32Snapshot(TH32CS_SNAPMODULE | TH32CS_SNAPMODULE32, pid_);
        if (snap != INVALID_HANDLE_VALUE) break;
        if (::GetLastError() != ERROR_BAD_LENGTH) break;
    }
    if (snap == INVALID_HANDLE_VALUE) return false;

    MODULEENTRY32W mod{};
    mod.dwSize = sizeof(mod);
    bool ok = false;
    if (::Module32FirstW(snap, &mod)) {
        do {
            if (_wcsicmp(mod.szModule, name) == 0) {
                out.base = reinterpret_cast<std::uint64_t>(mod.modBaseAddr);
                out.size = static_cast<std::uint64_t>(mod.modBaseSize);
                ok = true;
                break;
            }
        } while (::Module32NextW(snap, &mod));
    }
    ::CloseHandle(snap);
    return ok;
}

bool Process::read_raw(std::uint64_t address, void* dst, std::size_t len) const
{
    if (!handle_ || !dst || len == 0) return false;
    if (!plausible_pointer(address)) return false;

    SIZE_T moved = 0;
    const BOOL ok = ::ReadProcessMemory(handle_,
                                        reinterpret_cast<LPCVOID>(static_cast<std::uintptr_t>(address)),
                                        dst,
                                        len,
                                        &moved);
    // A partial read is a failure here: half a struct is worse than none.
    return ok != FALSE && moved == len;
}

bool Process::read_inline_string(std::uint64_t address, std::size_t capacity, std::string& out) const
{
    out.clear();
    if (capacity == 0 || capacity > 512) return false;

    std::vector<char> buffer(capacity, '\0');
    if (!read_raw(address, buffer.data(), buffer.size())) return false;

    buffer.back() = '\0';
    for (char c : buffer) {
        if (c == '\0') break;
        const unsigned char u = static_cast<unsigned char>(c);
        if (u >= 0x20 && u < 0x7F) out.push_back(c);
    }
    return !out.empty();
}
