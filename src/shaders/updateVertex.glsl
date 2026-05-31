#version 300 es
precision highp float;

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
