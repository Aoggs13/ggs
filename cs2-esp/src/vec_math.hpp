#pragma once

// Coordinate system assumed throughout this project:
//   Source 2 / CS2 world space, right-handed, Z up, 1 unit = 1 inch.
//   client.dll's view matrix is a combined view-projection stored ROW-MAJOR;
//   row 3 is the w row. Angles are degrees where they appear.
// If a dump tells you otherwise for your build, change world_to_screen, not
// the call sites.

struct Vec2 {
    float x = 0.0f;
    float y = 0.0f;
};

struct Vec3 {
    float x = 0.0f;
    float y = 0.0f;
    float z = 0.0f;

    Vec3 operator+(const Vec3& o) const noexcept { return Vec3{ x + o.x, y + o.y, z + o.z }; }
    Vec3 operator-(const Vec3& o) const noexcept { return Vec3{ x - o.x, y - o.y, z - o.z }; }

    float length() const noexcept;
    bool  finite() const noexcept;
    bool  plausible() const noexcept;   // finite and inside a sane map volume
};

struct Mat4 {
    float m[4][4] = {};

    bool finite() const noexcept;
    bool identity_like() const noexcept; // all-zero / untouched matrix detection
};

// Returns false when the point is behind the camera or the matrix is garbage.
bool world_to_screen(const Mat4& vp, const Vec3& world, int screen_w, int screen_h, Vec2& out);
