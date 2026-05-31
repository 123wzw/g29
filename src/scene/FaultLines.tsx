import { useMemo } from 'react';
import * as THREE from 'three';
import { CrossSectionPlane } from '../types';

interface FaultLinesProps {
  showFaultLines: boolean;
  crossSections: CrossSectionPlane[];
}

export function FaultLines({ showFaultLines, crossSections }: FaultLinesProps) {
  const faultLineGeometry = useMemo(() => {
    const points: THREE.Vector3[] = [];
    const segments = 100;
    const length = 200;

    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const z = (t - 0.5) * length;
      points.push(new THREE.Vector3(0, 0, z));
    }

    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    return geometry;
  }, []);

  const faultPlaneGeometry = useMemo(() => {
    const points: THREE.Vector3[] = [];
    const segments = 50;
    const length = 200;
    const depth = 50;

    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const z = (t - 0.5) * length;
      points.push(new THREE.Vector3(0, 0, z));
      points.push(new THREE.Vector3(0, -depth, z));
    }

    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    return geometry;
  }, []);

  const depthLinesGeometry = useMemo(() => {
    const points: THREE.Vector3[] = [];
    const depthMarkers = [10, 20, 30, 40, 50];
    const length = 200;

    depthMarkers.forEach((d) => {
      for (let i = 0; i <= 20; i++) {
        const t = i / 20;
        const z = (t - 0.5) * length;
        points.push(new THREE.Vector3(-2, -d, z));
        points.push(new THREE.Vector3(2, -d, z));
      }
    });

    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    return geometry;
  }, []);

  const crossSectionGeometries = useMemo(() => {
    return crossSections.map((section) => {
      const points: THREE.Vector3[] = [];
      const size = 100;

      if (section.normal[0] === 1) {
        for (let i = 0; i <= 50; i++) {
          const t = i / 50;
          const z = (t - 0.5) * size;
          points.push(new THREE.Vector3(0, 0, z));
          points.push(new THREE.Vector3(0, -size / 2, z));
        }
        for (let i = 0; i <= 50; i++) {
          const t = i / 50;
          const y = -t * size / 2;
          points.push(new THREE.Vector3(0, y, -size / 2));
          points.push(new THREE.Vector3(0, y, size / 2));
        }
      } else if (section.normal[1] === 1) {
        for (let i = 0; i <= 50; i++) {
          const t = i / 50;
          const x = (t - 0.5) * size;
          points.push(new THREE.Vector3(x, 0, -size / 2));
          points.push(new THREE.Vector3(x, 0, size / 2));
        }
        for (let i = 0; i <= 50; i++) {
          const t = i / 50;
          const z = (t - 0.5) * size;
          points.push(new THREE.Vector3(-size / 2, 0, z));
          points.push(new THREE.Vector3(size / 2, 0, z));
        }
      } else {
        for (let i = 0; i <= 50; i++) {
          const t = i / 50;
          const x = (t - 0.5) * size;
          points.push(new THREE.Vector3(x, 0, 0));
          points.push(new THREE.Vector3(x, -size / 2, 0));
        }
        for (let i = 0; i <= 50; i++) {
          const t = i / 50;
          const y = -t * size / 2;
          points.push(new THREE.Vector3(-size / 2, y, 0));
          points.push(new THREE.Vector3(size / 2, y, 0));
        }
      }

      return {
        geometry: new THREE.BufferGeometry().setFromPoints(points),
        color: section.normal[0] === 1 ? '#00ffff' : section.normal[1] === 1 ? '#ff00ff' : '#ffff00',
        visible: section.visible,
      };
    });
  }, [crossSections]);

  return (
    <group>
      {showFaultLines && (
        <>
          <lineSegments geometry={faultLineGeometry}>
            <lineBasicMaterial color="#ff6b35" linewidth={3} transparent opacity={0.9} />
          </lineSegments>
          <lineSegments geometry={faultPlaneGeometry}>
            <lineBasicMaterial color="#ff6b35" linewidth={1} transparent opacity={0.4} />
          </lineSegments>
          <lineSegments geometry={depthLinesGeometry}>
            <lineBasicMaterial color="#888888" linewidth={1} transparent opacity={0.3} />
          </lineSegments>
        </>
      )}

      {crossSectionGeometries.map((cs, index) => (
        cs.visible && (
          <lineSegments key={index} geometry={cs.geometry}>
            <lineBasicMaterial color={cs.color} linewidth={2} transparent opacity={0.7} />
          </lineSegments>
        )
      ))}
    </group>
  );
}
