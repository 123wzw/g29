export const updateVertexShader = `precision highp float;

in vec3 a_position;
in vec3 a_velocity;
in vec3 a_stress;
in vec3 a_initialPos;

out vec3 v_position;
out vec3 v_velocity;
out vec3 v_stress;

uniform float u_timeStep;
uniform float u_year;
uniform float u_playSpeed;
uniform vec3 u_faultCenter;
uniform float u_faultLength;
uniform float u_slipRate;
uniform float u_deltaTime;

void main() {
    float distToFault = abs(a_position.x);
    float depth = abs(a_position.y);
    float depthFactor = max(0.0, 1.0 - depth / 50.0);
    
    float elasticStrain = u_year * u_slipRate * 0.0001;
    float slipFactor = exp(-distToFault / 20.0) * max(0.0, depthFactor);
    
    float earthquakeCycle = sin(u_year * 0.02) * 0.5 + 0.5;
    float suddenSlip = step(0.95, earthquakeCycle) * 5.0;
    
    float stressMag = length(a_stress);
    float failureThreshold = 8.0;
    float stressRelief = step(failureThreshold, stressMag) * 0.3;
    
    vec3 displacement = vec3(
        (elasticStrain * slipFactor + suddenSlip * slipFactor) * sign(a_position.x + 0.001),
        a_stress.y * 0.01 * slipFactor,
        a_stress.z * 0.005
    );
    
    v_position = a_position + displacement * u_deltaTime * u_playSpeed;
    v_velocity = displacement / max(u_deltaTime, 0.001);
    v_stress = a_stress + vec3(slipFactor * 0.05, 0.0, 0.0) * u_deltaTime * 10.0;
    v_stress *= (1.0 - stressRelief);
    
    v_position.y = min(v_position.y, 0.0);
    
    gl_Position = vec4(v_position, 1.0);
}
`;

export const updateFragmentShader = `precision highp float;

out vec4 fragColor;

void main() {
    fragColor = vec4(1.0);
}
`;

export const renderVertexShader = `precision highp float;

in vec3 a_position;
in vec3 a_stress;
in vec3 a_velocity;
in float a_highlight;

out vec3 v_stress;
out vec3 v_velocity;
out float v_depth;
out float v_distToFault;
out float v_isValid;
out float v_highlight;

uniform mat4 u_modelViewMatrix;
uniform mat4 u_projectionMatrix;
uniform float u_particleSize;
uniform float u_highlightIntensity;

const float BOUNDARY_X = 80.0;
const float BOUNDARY_Z = 120.0;
const float BOUNDARY_Y_MIN = -55.0;
const float BOUNDARY_Y_MAX = 5.0;

void main() {
    vec3 clampedPos = a_position;
    clampedPos.x = clamp(clampedPos.x, -BOUNDARY_X, BOUNDARY_X);
    clampedPos.y = clamp(clampedPos.y, BOUNDARY_Y_MIN, BOUNDARY_Y_MAX);
    clampedPos.z = clamp(clampedPos.z, -BOUNDARY_Z, BOUNDARY_Z);
    
    float posDiff = length(a_position - clampedPos);
    v_isValid = posDiff > 0.1 ? 0.0 : 1.0;
    
    vec3 clampedStress = a_stress;
    float stressMag = length(clampedStress);
    if (stressMag > 15.0 && stressMag > 0.0) {
        clampedStress *= 15.0 / stressMag;
    }
    
    vec3 clampedVel = a_velocity;
    float velMag = length(clampedVel);
    if (velMag > 10.0 && velMag > 0.0) {
        clampedVel *= 10.0 / velMag;
    }
    
    v_stress = clampedStress;
    v_velocity = clampedVel;
    v_depth = clampedPos.y;
    v_distToFault = abs(clampedPos.x);
    v_highlight = a_highlight * u_highlightIntensity;
    
    vec4 mvPosition = u_modelViewMatrix * vec4(clampedPos, 1.0);
    float sizeMultiplier = 1.0 + v_highlight * 2.0;
    gl_PointSize = u_particleSize * sizeMultiplier * (300.0 / -mvPosition.z);
    gl_Position = u_projectionMatrix * mvPosition;
}
`;

export const renderFragmentShader = `precision highp float;

in vec3 v_stress;
in vec3 v_velocity;
in float v_depth;
in float v_distToFault;
in float v_isValid;
in float v_highlight;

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
    if (v_isValid < 0.5) discard;
    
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
    
    vec3 highlightColor = vec3(1.0, 0.9, 0.2);
    float highlightPulse = 0.5 + 0.5 * sin(u_time * 4.0);
    color = mix(color, highlightColor, v_highlight * (0.6 + 0.4 * highlightPulse));
    
    float alpha = smoothstep(0.5, 0.0, dist);
    float glow = 1.0 + smoothstep(0.3, 0.0, dist) * 1.5;
    float highlightGlow = 1.0 + v_highlight * 2.0;
    vec3 finalColor = color * glow * highlightGlow;
    
    float finalAlpha = alpha * (0.9 + v_highlight * 0.1);
    fragColor = vec4(finalColor, finalAlpha);
}
`;
