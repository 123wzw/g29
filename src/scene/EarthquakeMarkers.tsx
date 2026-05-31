import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { EarthquakeEvent } from '../types';

interface EarthquakeMarkersProps {
  events: EarthquakeEvent[];
  selectedId: string | null;
  onMarkerClick?: (event: EarthquakeEvent) => void;
}

export function EarthquakeMarkers({ events, selectedId, onMarkerClick }: EarthquakeMarkersProps) {
  const groupRef = useRef<THREE.Group>(null);

  const markerData = useMemo(() => {
    const positions = new Float32Array(events.length * 3);
    const sizes = new Float32Array(events.length);
    const colors = new Float32Array(events.length * 3);

    events.forEach((event, i) => {
      positions[i * 3] = event.position[0];
      positions[i * 3 + 1] = event.position[1];
      positions[i * 3 + 2] = event.position[2];

      const isSelected = event.id === selectedId;
      sizes[i] = isSelected ? 8 + event.magnitude * 2 : 4 + event.magnitude;

      const color = isSelected
        ? new THREE.Color(0xffaa00)
        : new THREE.Color(0xff3333).lerp(new THREE.Color(0xff0000), event.magnitude / 10);
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
    });

    return { positions, sizes, colors };
  }, [events, selectedId]);

  useFrame((state) => {
    if (!groupRef.current) return;

    const time = state.clock.elapsedTime;
    groupRef.current.children.forEach((child, i) => {
      if (child instanceof THREE.Points) {
        const material = child.material as THREE.ShaderMaterial;
        if (material.uniforms?.u_time) {
          material.uniforms.u_time.value = time;
        }

        const isSelected = events[i]?.id === selectedId;
        const baseScale = isSelected ? 1.5 : 1;
        const pulse = 1 + Math.sin(time * 3 + i) * 0.3;
        child.scale.setScalar(baseScale * pulse);
      }
    });
  });

  const markerShaderMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: {
        u_time: { value: 0 },
        u_pixelRatio: { value: window.devicePixelRatio },
      },
      vertexShader: `
        attribute float a_size;
        attribute vec3 a_color;
        varying vec3 v_color;
        varying float v_time;
        uniform float u_time;
        uniform float u_pixelRatio;
        void main() {
          v_color = a_color;
          v_time = u_time;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          float pulse = 1.0 + sin(u_time * 4.0) * 0.3;
          gl_PointSize = a_size * u_pixelRatio * pulse * (300.0 / -mvPosition.z);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        varying vec3 v_color;
        varying float v_time;
        void main() {
          vec2 coord = gl_PointCoord - vec2(0.5);
          float dist = length(coord);
          if (dist > 0.5) discard;

          float glow = smoothstep(0.5, 0.0, dist);
          float core = smoothstep(0.3, 0.0, dist);
          float flash = 0.5 + 0.5 * sin(v_time * 8.0);

          vec3 finalColor = v_color * (0.8 + flash * 0.4);
          float alpha = glow * 0.9;

          finalColor += vec3(1.0, 1.0, 0.8) * core * flash * 0.5;

          gl_FragColor = vec4(finalColor, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
  }, []);

  return (
    <group ref={groupRef}>
      {events.map((event, i) => (
        <points
          key={event.id}
          onClick={(e) => {
            e.stopPropagation();
            if (onMarkerClick) onMarkerClick(event);
          }}
        >
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              count={1}
              array={new Float32Array([
                markerData.positions[i * 3],
                markerData.positions[i * 3 + 1],
                markerData.positions[i * 3 + 2],
              ])}
              itemSize={3}
            />
            <bufferAttribute
              attach="attributes-a_size"
              count={1}
              array={new Float32Array([markerData.sizes[i]])}
              itemSize={1}
            />
            <bufferAttribute
              attach="attributes-a_color"
              count={1}
              array={new Float32Array([
                markerData.colors[i * 3],
                markerData.colors[i * 3 + 1],
                markerData.colors[i * 3 + 2],
              ])}
              itemSize={3}
            />
          </bufferGeometry>
          <primitive object={markerShaderMaterial.clone()} attach="material" />
        </points>
      ))}
    </group>
  );
}
