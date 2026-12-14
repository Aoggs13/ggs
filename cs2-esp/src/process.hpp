#pragma once

#include <cstdint>
#include <string>
#include <type_traits>

#define WIN32_LEAN_AND_MEAN
#include <Windows.h>

// External, read-only attachment. Handle is opened with the smallest mask that
// still allows ReadProcessMemory.
// VAC territory: read-only external with this access mask is the survivable
// shape; injecting into cs2.exe is an account risk.

struct ModuleInfoLite {
    std::uint64_t base = 0;
    std::uint64_t size = 0;
    bool valid() const noexcept { return base != 0 && size != 0; }
};

class Process {
public:
    Process() = default;
    ~Process();

    Process(const Process&)            = delete;
    Process& operator=(const Process&) = delete;

    // Finds cs2.exe, verifies client.dll and engine2.dll are mapped.
    bool attach(const wchar_t* exe_name, std::string& error);
    void detach();

    bool attached() const noexcept { return handle_ != nullptr; }
    bool alive() const;

    std::uint32_t pid() const noexcept { return pid_; }
    const ModuleInfoLite& client() const noexcept { return client_; }
    const ModuleInfoLite& engine() const noexcept { return engine_; }

    bool in_client(std::uint64_t address, std::uint64_t span = 1) const noexcept;
    static bool plausible_pointer(std::uint64_t address) noexcept;

    bool read_raw(std::uint64_t address, void* dst, std::size_t len) const;

    template <typename T>
    bool read(std::uint64_t address, T& out) const
    {
        static_assert(std::is_trivially_copyable_v<T>, "read<T> needs a trivially copyable T");
        return read_raw(address, &out, sizeof(T));
    }

    // Reads an inline char array and keeps only printable ASCII.
    bool read_inline_string(std::uint64_t address, std::size_t capacity, std::string& out) const;

private:
    bool resolve_module(const wchar_t* name, ModuleInfoLite& out) const;

    HANDLE         handle_ = nullptr;
    std::uint32_t  pid_    = 0;
    ModuleInfoLite client_{};
    ModuleInfoLite engine_{};
};
