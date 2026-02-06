// GLSL Shader sources for water/lava tiling GIF generator (GLSL 300 es / WebGL 2)

export const vertexShader = `#version 300 es
in vec2 a_position;
out vec2 v_uv;

void main() {
    v_uv = a_position * 0.5 + 0.5;
    gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

export const fragmentShader = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform float u_time;        // 0..1 normalized loop time
uniform float u_scale;       // noise zoom (feature size)
uniform float u_speed;       // animation intensity (temporal radius)
uniform float u_octaves;     // number of noise layers
uniform float u_lacunarity;  // frequency multiplier per octave
uniform float u_persistence; // amplitude multiplier per octave
uniform float u_distortion;  // domain warp amount
uniform float u_flowAngle;   // flow direction in radians
uniform float u_flowSpeed;   // tiles per loop (integer for seamless looping)
uniform float u_brightness;
uniform float u_contrast;
uniform int u_noiseType;     // 0=simplex, 1=worley, 2=caustics, 3=ridged
uniform bool u_showTiled;

uniform bool u_textureMode;
uniform sampler2D u_texture;
uniform float u_texDistortion;
uniform float u_texScale;
uniform float u_texSpeed;
uniform float u_texOctaves;

uniform vec3 u_colors[5];
uniform float u_colorStops[5];
uniform int u_colorCount;

// ============================================================
// Utility functions
// ============================================================

vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
float mod289(float x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 10.0) * x); }
float permute(float x) { return mod289(((x * 34.0) + 10.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
float taylorInvSqrt(float r) { return 1.79284291400159 - 0.85373472095314 * r; }

const float TAU = 6.28318530718;

// ============================================================
// 4D Simplex Noise (Ashima Arts / Ian McEwan)
// Required for seamless 2D tiling + time looping via torus mapping
// ============================================================

vec4 grad4(float j, vec4 ip) {
    const vec4 ones = vec4(1.0, 1.0, 1.0, -1.0);
    vec4 p, s;
    p.xyz = floor(fract(vec3(j) * ip.xyz) * 7.0) * ip.z - 1.0;
    p.w = 1.5 - dot(abs(p.xyz), ones.xyz);
    s = vec4(lessThan(p, vec4(0.0)));
    p.xyz = p.xyz + (s.xyz * 2.0 - 1.0) * s.www;
    return p;
}

float snoise4(vec4 v) {
    const vec4 C = vec4(
        0.138196601125011,   // (5 - sqrt(5))/20  G4
        0.276393202250021,   // 2 * G4
        0.414589803375032,   // 3 * G4
        -0.447213595499958   // -1 + 4 * G4
    );
    const float F4 = 0.309016994374947451; // (sqrt(5)-1)/4

    vec4 i  = floor(v + dot(v, vec4(F4)));
    vec4 x0 = v - i + dot(i, C.xxxx);

    vec4 i0;
    vec3 isX = step(x0.yzw, x0.xxx);
    vec3 isYZ = step(x0.zww, x0.yyz);
    i0.x = isX.x + isX.y + isX.z;
    i0.yzw = 1.0 - isX;
    i0.y += isYZ.x + isYZ.y;
    i0.zw += 1.0 - isYZ.xy;
    i0.z += isYZ.z;
    i0.w += 1.0 - isYZ.z;

    vec4 i3 = clamp(i0, 0.0, 1.0);
    vec4 i2 = clamp(i0 - 1.0, 0.0, 1.0);
    vec4 i1 = clamp(i0 - 2.0, 0.0, 1.0);

    vec4 x1 = x0 - i1 + C.xxxx;
    vec4 x2 = x0 - i2 + C.yyyy;
    vec4 x3 = x0 - i3 + C.zzzz;
    vec4 x4 = x0 + C.wwww;

    i = mod289(i);
    float j0 = permute(permute(permute(permute(i.w) + i.z) + i.y) + i.x);
    vec4 j1 = permute(permute(permute(permute(
        i.w + vec4(i1.w, i2.w, i3.w, 1.0))
      + i.z + vec4(i1.z, i2.z, i3.z, 1.0))
      + i.y + vec4(i1.y, i2.y, i3.y, 1.0))
      + i.x + vec4(i1.x, i2.x, i3.x, 1.0));

    vec4 ip = vec4(1.0/294.0, 1.0/49.0, 1.0/7.0, 0.0);

    vec4 p0 = grad4(j0,   ip);
    vec4 p1 = grad4(j1.x, ip);
    vec4 p2 = grad4(j1.y, ip);
    vec4 p3 = grad4(j1.z, ip);
    vec4 p4 = grad4(j1.w, ip);

    vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
    p0 *= norm.x;
    p1 *= norm.y;
    p2 *= norm.z;
    p3 *= norm.w;
    p4 *= taylorInvSqrt(dot(p4, p4));

    vec3 m0 = max(0.6 - vec3(dot(x0,x0), dot(x1,x1), dot(x2,x2)), 0.0);
    vec2 m1 = max(0.6 - vec2(dot(x3,x3), dot(x4,x4)), 0.0);
    m0 = m0 * m0;
    m1 = m1 * m1;
    return 49.0 * (dot(m0*m0, vec3(dot(p0,x0), dot(p1,x1), dot(p2,x2)))
                 + dot(m1*m1, vec2(dot(p3,x3), dot(p4,x4))));
}

// ============================================================
// Flow: integer tile displacement for seamless looping
// ============================================================

vec2 getFlow() {
    vec2 flow = vec2(cos(u_flowAngle), sin(u_flowAngle)) * u_flowSpeed;
    return round(flow);
}

// ============================================================
// Seamlessly tiling + looping noise via 4D torus mapping
//
// How it works:
// - UV (x,y) each map to a circle in 4D: (cos(x*TAU), sin(x*TAU), cos(y*TAU), sin(y*TAU))
//   This is a torus — it repeats perfectly when x or y changes by 1.
// - Time maps to a small circle added to the spatial coordinates,
//   creating animation that loops when t goes 0->1.
// - Flow shifts UV by integer amounts over one loop, which is invisible
//   to the torus mapping (cos wraps every integer).
// - The 'radius' parameter controls how much of the 4D noise field
//   we traverse, giving us control over feature scale.
// ============================================================

float tilingNoise(vec2 uv, float t, float radius, float phase) {
    vec2 flow = getFlow();
    vec2 uv_f = uv + flow * t;

    float ax = uv_f.x * TAU + phase;
    float ay = uv_f.y * TAU + phase * 1.7;
    float at = t * TAU;

    float rt = radius * 0.4 * u_speed;

    return snoise4(vec4(
        cos(ax) * radius,
        sin(ax) * radius + cos(at) * rt,
        cos(ay) * radius,
        sin(ay) * radius + sin(at) * rt
    ));
}

// Convenience: default phase = 0
float tilingNoise(vec2 uv, float t, float radius) {
    return tilingNoise(uv, t, radius, 0.0);
}

// ============================================================
// Worley / Voronoi noise (tiling via modular grid)
// ============================================================

float worleyNoise(vec2 uv, float t, float gridSize) {
    vec2 flow = getFlow();
    vec2 uv_f = uv + flow * t;

    gridSize = max(1.0, round(gridSize));

    vec2 p = uv_f * gridSize;
    vec2 ip = floor(p);
    vec2 fp = fract(p);

    // Time looping via torus
    float ct = cos(t * TAU);
    float st = sin(t * TAU);

    float minDist = 1.0;
    float secondMin = 1.0;

    for (int x = -1; x <= 1; x++) {
        for (int y = -1; y <= 1; y++) {
            vec2 neighbor = vec2(float(x), float(y));
            vec2 cell = ip + neighbor;
            vec2 wc = mod(cell, gridSize);

            // Hash cell to get a point
            float h = permute(permute(wc.x + 0.5) + wc.y + 0.5);
            vec2 pt = vec2(fract(h / 41.0), fract(h / 289.0));

            // Animate point positions (loops because ct/st loop)
            pt = 0.5 + 0.35 * u_speed * vec2(
                sin(ct * 1.5 + pt.x * TAU),
                sin(st * 1.5 + pt.y * TAU)
            );

            vec2 diff = neighbor + pt - fp;
            float dist = length(diff);

            if (dist < minDist) {
                secondMin = minDist;
                minDist = dist;
            } else if (dist < secondMin) {
                secondMin = dist;
            }
        }
    }

    return secondMin - minDist;
}

// ============================================================
// Caustics: three tiling noise layers at different orientations
// Uses coordinate swaps instead of rotation to preserve tiling
// ============================================================

float causticsNoise(vec2 uv, float t, float radius) {
    vec2 flow = getFlow();
    vec2 uv_f = uv + flow * t;
    float at = t * TAU;
    float rt = radius * 0.4 * u_speed;

    // Layer 1: standard orientation
    float ax1 = uv_f.x * TAU;
    float ay1 = uv_f.y * TAU;
    float n1 = snoise4(vec4(
        cos(ax1) * radius, sin(ax1) * radius + cos(at) * rt,
        cos(ay1) * radius, sin(ay1) * radius + sin(at) * rt
    ));

    // Layer 2: swap X and Y axes (effectively 90 degree rotation)
    float n2 = snoise4(vec4(
        cos(ay1) * radius, sin(ay1) * radius + cos(at + 2.1) * rt,
        cos(ax1) * radius, sin(ax1) * radius + sin(at + 2.1) * rt
    ));

    // Layer 3: diagonal orientation (x+y, x-y)
    float ad = (uv_f.x + uv_f.y) * TAU;
    float ae = (uv_f.x - uv_f.y) * TAU;
    float n3 = snoise4(vec4(
        cos(ad) * radius, sin(ad) * radius + cos(at + 4.2) * rt,
        cos(ae) * radius, sin(ae) * radius + sin(at + 4.2) * rt
    ));

    // Combine with abs for bright caustic lines
    float v = (abs(n1) + abs(n2) + abs(n3)) / 3.0;
    return pow(v, 0.5);
}

// ============================================================
// Ridged noise
// ============================================================

float ridgedNoise(vec2 uv, float t, float radius, float phase) {
    float n = tilingNoise(uv, t, radius, phase);
    return 1.0 - abs(n) * 2.0;
}

// ============================================================
// FBM with proper tiling at all octaves
// ============================================================

float fbmNoise(vec2 uv, float t) {
    float value = 0.0;
    float amplitude = 1.0;
    float frequency = 1.0;
    float maxAmp = 0.0;
    float baseRadius = 1.0 / u_scale;

    int oct = int(u_octaves);

    for (int i = 0; i < 8; i++) {
        if (i >= oct) break;

        float fi = float(i);
        float radius = baseRadius * frequency;
        float phase = fi * 2.3;
        float n = 0.0;

        if (u_noiseType == 0) {
            n = tilingNoise(uv, t, radius, phase);
        } else if (u_noiseType == 1) {
            n = worleyNoise(uv, t, u_scale * frequency);
        } else if (u_noiseType == 2) {
            n = causticsNoise(uv, t, radius);
        } else {
            n = ridgedNoise(uv, t, radius, phase);
        }

        value += n * amplitude;
        maxAmp += amplitude;
        amplitude *= u_persistence;
        frequency *= u_lacunarity;
    }

    return value / maxAmp;
}

// ============================================================
// Domain warp (uses tiling noise, so also tiles+loops)
// ============================================================

vec2 domainWarp(vec2 uv, float t) {
    if (u_distortion < 0.001) return uv;

    float radius = 1.0 / u_scale;

    // Sample two independent tiling noise values for x/y warp
    // UV offsets ensure they're uncorrelated; t is NOT scaled (looping preserved)
    float nx = tilingNoise(uv + vec2(5.2, 1.3), t, radius, 7.0);
    float ny = tilingNoise(uv + vec2(9.7, 2.8), t, radius, 13.0);

    return uv + vec2(nx, ny) * u_distortion * 0.3;
}

// ============================================================
// Gradient mapping
// ============================================================

vec3 applyGradient(float t) {
    t = clamp(t, 0.0, 1.0);

    if (u_colorCount <= 1) return u_colors[0];

    for (int i = 0; i < 4; i++) {
        if (i + 1 >= u_colorCount) break;
        if (t <= u_colorStops[i + 1]) {
            float range = u_colorStops[i + 1] - u_colorStops[i];
            float local = (t - u_colorStops[i]) / max(range, 0.001);
            return mix(u_colors[i], u_colors[i + 1], smoothstep(0.0, 1.0, local));
        }
    }

    return u_colors[u_colorCount - 1];
}

// ============================================================
// Main
// ============================================================

void main() {
    vec2 uv = v_uv;

    if (u_showTiled) {
        uv = fract(uv * 2.0);
    }

    float t = u_time; // Always 0..1, one full seamless loop

    if (u_textureMode) {
        // Texture distortion mode with layered noise (fbm-style)
        float baseRadius = 1.0 / u_texScale;
        int texOct = int(u_texOctaves);

        // Accumulate distortion from multiple octaves
        vec2 distort = vec2(0.0);
        float amplitude = 1.0;
        float frequency = 1.0;
        float maxAmp = 0.0;

        for (int i = 0; i < 6; i++) {
            if (i >= texOct) break;
            float fi = float(i);
            float radius = baseRadius * frequency;
            // Override speed for texture mode
            float savedSpeed = u_speed;
            float rt = radius * 0.4 * u_texSpeed;

            float ax_x = (uv.x + getFlow().x * t) * TAU;
            float ay_x = (uv.y + getFlow().y * t) * TAU;
            float ax_y = (uv.x + getFlow().x * t) * TAU;
            float ay_y = (uv.y + getFlow().y * t) * TAU;
            float at = t * TAU;

            float nx = snoise4(vec4(
                cos(ax_x + fi * 2.3) * radius,
                sin(ax_x + fi * 2.3) * radius + cos(at) * rt,
                cos(ay_x + fi * 2.3 * 1.7) * radius,
                sin(ay_x + fi * 2.3 * 1.7) * radius + sin(at) * rt
            ));
            float ny = snoise4(vec4(
                cos(ax_y + fi * 2.3 + 7.0) * radius,
                sin(ax_y + fi * 2.3 + 7.0) * radius + cos(at) * rt,
                cos(ay_y + fi * 2.3 * 1.7 + 11.0) * radius,
                sin(ay_y + fi * 2.3 * 1.7 + 11.0) * radius + sin(at) * rt
            ));

            distort += vec2(nx, ny) * amplitude;
            maxAmp += amplitude;
            amplitude *= 0.5;
            frequency *= 2.0;
        }

        distort /= maxAmp;

        vec2 warpedUV = uv + distort * u_texDistortion * 0.1;

        // Add flow as integer displacement (loops seamlessly via fract)
        vec2 flow = getFlow();
        warpedUV += flow * t;
        warpedUV = fract(warpedUV);

        vec3 color = texture(u_texture, warpedUV).rgb;

        color = (color - 0.5) * u_contrast + 0.5 + u_brightness;
        color = clamp(color, 0.0, 1.0);

        fragColor = vec4(color, 1.0);
    } else {
        // Procedural mode
        vec2 warpedUV = domainWarp(uv, t);
        float n = fbmNoise(warpedUV, t);

        // Normalize to 0..1
        n = n * 0.5 + 0.5;

        // Brightness/contrast
        n = (n - 0.5) * u_contrast + 0.5 + u_brightness;
        n = clamp(n, 0.0, 1.0);

        vec3 color = applyGradient(n);
        fragColor = vec4(color, 1.0);
    }
}
`;
