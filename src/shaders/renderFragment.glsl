#version 300 es
precision highp float;

in vec3 v_stress;
in vec3 v_velocity;
in float v_depth;
in float v_distToFault;

out vec4 fragColor;

uniform int u_colorMode;
uniform float u_stressMin;
uniform float u_stressMax;
uniform float u_time;

vec3 inferno(float t) {
    t = clamp(t, 0.0, 1.0);
    vec3 c0 = vec3(0.0, 0.0, 0.0);
    vec3 c1 = vec3(0.2, 0.05, 0.3);
    vec3 c2 = vec3(0.5, 0.1, 0.4);
    vec3 c3 = vec3(0.8, 0.3, 0.2);
    vec3 c4 = vec3(1.0, 0.7, 0.4);
    vec3 c5 = vec3(1.0, 1.0, 0.9);
    
    if (t < 0.2) return mix(c0, c1, t * 5.0);
    else if (t < 0.4) return mix(c1, c2, (t - 0.2) * 5.0);
    else if (t < 0.6) return mix(c2, c3, (t - 0.4) * 5.0);
    else if (t < 0.8) return mix(c3, c4, (t - 0.6) * 5.0);
    else return mix(c4, c5, (t - 0.8) * 5.0);
}

vec3 viridis(float t) {
    t = clamp(t, 0.0, 1.0);
    vec3 c0 = vec3(0.05, 0.02, 0.15);
    vec3 c1 = vec3(0.1, 0.4, 0.3);
    vec3 c2 = vec3(0.3, 0.7, 0.3);
    vec3 c3 = vec3(0.7, 0.9, 0.2);
    vec3 c4 = vec3(1.0, 0.9, 0.3);
    
    if (t < 0.25) return mix(c0, c1, t * 4.0);
    else if (t < 0.5) return mix(c1, c2, (t - 0.25) * 4.0);
    else if (t < 0.75) return mix(c2, c3, (t - 0.5) * 4.0);
    else return mix(c3, c4, (t - 0.75) * 4.0);
}

vec3 plasma(float t) {
    t = clamp(t, 0.0, 1.0);
    vec3 c0 = vec3(0.05, 0.0, 0.15);
    vec3 c1 = vec3(0.3, 0.0, 0.5);
    vec3 c2 = vec3(0.6, 0.1, 0.5);
    vec3 c3 = vec3(0.9, 0.3, 0.3);
    vec3 c4 = vec3(1.0, 0.8, 0.2);
    
    if (t < 0.25) return mix(c0, c1, t * 4.0);
    else if (t < 0.5) return mix(c1, c2, (t - 0.25) * 4.0);
    else if (t < 0.75) return mix(c2, c3, (t - 0.5) * 4.0);
    else return mix(c3, c4, (t - 0.75) * 4.0);
}

void main() {
    vec2 coord = gl_PointCoord - vec2(0.5);
    float dist = length(coord);
    if (dist > 0.5) discard;
    
    float stressMag = length(v_stress);
    float velocityMag = length(v_velocity);
    float t = (stressMag - u_stressMin) / (u_stressMax - u_stressMin);
    t = clamp(t, 0.0, 1.0);
    
    vec3 color;
    if (u_colorMode == 0) {
        color = inferno(t);
    } else if (u_colorMode == 1) {
        color = viridis(t);
    } else if (u_colorMode == 2) {
        color = plasma(t);
    } else if (u_colorMode == 3) {
        float depthT = clamp((v_depth + 50.0) / 50.0, 0.0, 1.0);
        color = mix(vec3(0.1, 0.3, 0.7), vec3(0.95, 0.4, 0.15), depthT);
    } else {
        float velT = clamp(velocityMag * 0.1, 0.0, 1.0);
        color = mix(vec3(0.1, 0.2, 0.4), vec3(0.9, 0.2, 0.1), velT);
    }
    
    float faultGlow = exp(-v_distToFault / 8.0) * 0.8;
    color += vec3(1.0, 0.3, 0.1) * faultGlow * (0.5 + 0.5 * sin(u_time * 2.0));
    
    float alpha = smoothstep(0.5, 0.0, dist);
    float glow = 1.0 + smoothstep(0.3, 0.0, dist) * 1.5;
    vec3 finalColor = color * glow;
    
    fragColor = vec4(finalColor, alpha * 0.9);
}
