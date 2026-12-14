cmake_minimum_required(VERSION 3.21)
project(cs2_esp LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

if(NOT MSVC)
    message(FATAL_ERROR "Windows x64 / MSVC only")
endif()

include(FetchContent)

FetchContent_Declare(
    imgui_src
    GIT_REPOSITORY https://github.com/ocornut/imgui.git
    GIT_TAG        v1.91.5
)
FetchContent_Declare(
    nlohmann_json
    GIT_REPOSITORY https://github.com/nlohmann/json.git
    GIT_TAG        v3.11.3
)
set(JSON_BuildTests OFF CACHE INTERNAL "")
FetchContent_MakeAvailable(imgui_src nlohmann_json)

add_library(imgui_backend STATIC
    ${imgui_src_SOURCE_DIR}/imgui.cpp
    ${imgui_src_SOURCE_DIR}/imgui_draw.cpp
    ${imgui_src_SOURCE_DIR}/imgui_tables.cpp
    ${imgui_src_SOURCE_DIR}/imgui_widgets.cpp
    ${imgui_src_SOURCE_DIR}/backends/imgui_impl_win32.cpp
    ${imgui_src_SOURCE_DIR}/backends/imgui_impl_dx11.cpp
)
target_include_directories(imgui_backend PUBLIC
    ${imgui_src_SOURCE_DIR}
    ${imgui_src_SOURCE_DIR}/backends
)
target_link_libraries(imgui_backend PUBLIC d3d11 dxgi d3dcompiler dwmapi)
target_compile_definitions(imgui_backend PUBLIC
    IMGUI_DISABLE_OBSOLETE_FUNCTIONS
    UNICODE
    _UNICODE
    NOMINMAX
)

add_executable(cs2_esp
    src/offsets.cpp
    src/vec_math.cpp
    src/settings.cpp
    src/process.cpp
    src/game.cpp
    src/overlay.cpp
    src/esp.cpp
    src/main.cpp
)

target_include_directories(cs2_esp PRIVATE ${CMAKE_CURRENT_SOURCE_DIR}/src)
target_link_libraries(cs2_esp PRIVATE imgui_backend nlohmann_json::nlohmann_json)
target_compile_definitions(cs2_esp PRIVATE UNICODE _UNICODE NOMINMAX WIN32_LEAN_AND_MEAN)
target_compile_options(cs2_esp PRIVATE /W4 /permissive- /MP)
set_target_properties(cs2_esp PROPERTIES
    VS_DEBUGGER_WORKING_DIRECTORY ${CMAKE_CURRENT_SOURCE_DIR}
)

add_custom_command(TARGET cs2_esp POST_BUILD
    COMMAND ${CMAKE_COMMAND} -E copy_if_different
            ${CMAKE_CURRENT_SOURCE_DIR}/offsets.json
            $<TARGET_FILE_DIR:cs2_esp>/offsets.json
)
