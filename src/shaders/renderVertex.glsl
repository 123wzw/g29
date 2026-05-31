#version 300 es
precision highp float;

in vec3 a_position;
in vec3 a_stress;
in vec3 a_velocity;

out vec3 v_stress;
out vec3 v_velocity;
out float v_depth;
out float v_distToFault;

uniform mat4 u_modelViewMatrix;
uniform mat4 u_projectionMatrix;
uniform float u_particleSize;

void main() {
    v_stress = a_stress;
    v_velocity = a_velocity;
    v_depth = a_position.y;
    v_distToFault = abs(a_position.x);
    
    vec4 mvPosition = u_modelViewMatrix * vec4(a_position, 1.0);
    gl_PointSize = u_particleSize * (300.0 / -mvPosition.z);
    gl_Position = u_projectionMatrix * mvPosition;
}
