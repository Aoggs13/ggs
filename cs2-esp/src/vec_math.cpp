#include "vec_math.hpp"

#include <cmath>

namespace {
constexpr float kMapBound = 65536.0f; // CS2 playable volume is far inside this
}

float Vec3::length() const noexcept
{
    return std::sqrt(x * x + y * y + z * z);
}

bool Vec3::finite() const noexcept
{
    return std::isfinite(x) && std::isfinite(y) && std::isfinite(z);
}

bool Vec3::plausible() const noexcept
{
    if (!finite()) return false;
    return std::fabs(x) < kMapBound && std::fabs(y) < kMapBound && std::fabs(z) < kMapBound;
}

bool Mat4::finite() const noexcept
{
    for (int r = 0; r < 4; ++r) {
        for (int c = 0; c < 4; ++c) {
            if (!std::isfinite(m[r][c])) return false;
        }
    }
    return true;
}

bool Mat4::identity_like() const noexcept
{
    float sum = 0.0f;
    for (int r = 0; r < 4; ++r) {
        for (int c = 0; c < 4; ++c) {
            sum += std::fabs(m[r][c]);
        }
    }
    return sum < 1e-4f;
}

bool world_to_screen(const Mat4& vp, const Vec3& world, int screen_w, int screen_h, Vec2& out)
{
    if (screen_w <= 0 || screen_h <= 0) return false;
    if (!vp.finite() || vp.identity_like()) return false;
    if (!world.plausible()) return false;

    const float w = vp.m[3][0] * world.x + vp.m[3][1] * world.y + vp.m[3][2] * world.z + vp.m[3][3];
    if (w < 0.01f) return false; // behind the camera or on the plane

    const float cx = vp.m[0][0] * world.x + vp.m[0][1] * world.y + vp.m[0][2] * world.z + vp.m[0][3];
    const float cy = vp.m[1][0] * world.x + vp.m[1][1] * world.y + vp.m[1][2] * world.z + vp.m[1][3];

    const float inv = 1.0f / w;
    out.x = (static_cast<float>(screen_w) * 0.5f) * (1.0f + cx * inv);
    out.y = (static_cast<float>(screen_h) * 0.5f) * (1.0f - cy * inv);

    return std::isfinite(out.x) && std::isfinite(out.y);
}
