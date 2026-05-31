## 1. 架构设计

```mermaid
graph TD
    subgraph "用户界面层"
        A1["React UI组件"]
        A2["控制面板"]
        A3["时间滑块"]
        A4["信息显示面板"]
    end
    
    subgraph "状态管理层"
        B1["Zustand Store"]
        B2["时间状态"]
        B3["渲染参数"]
        B4["交互状态"]
    end
    
    subgraph "业务逻辑层"
        C1["地质力学模型"]
        C2["应力张量计算"]
        C3["时间演化控制"]
        C4["颜色映射器"]
    end
    
    subgraph "3D渲染层"
        D1["Three.js场景"]
        D2["GPU粒子系统"]
        D3["WebGL2 Transform Feedback"]
        D4["后处理效果"]
    end
    
    subgraph "数据层"
        E1["断层参数配置"]
        E2["粒子初始数据"]
        E3["颜色映射表"]
    end
    
    A1 --> B1
    A2 --> B1
    A3 --> B1
    A4 --> B1
    
    B1 --> C1
    B2 --> C3
    B3 --> D1
    B4 --> D1
    
    C1 --> C2
    C2 --> D2
    C3 --> D2
    C4 --> D2
    
    D1 --> D2
    D2 --> D3
    D2 --> D4
    
    E1 --> C1
    E2 --> D2
    E3 --> C4
```

## 2. 技术描述

- **前端框架**：React@18 + TypeScript + Vite@5
- **样式方案**：TailwindCSS@3 + CSS变量
- **状态管理**：Zustand@4
- **3D渲染**：Three@0.160 + @react-three/fiber@8 + @react-three/drei@9 + @react-three/postprocessing@2
- **GPU计算**：WebGL2 Transform Feedback + 自定义GLSL Shader
- **图标**：Lucide React

## 3. 核心模块说明

### 3.1 地质力学模型模块 (`src/geology/`)
- **FaultModel.ts**：断层参数定义与几何模型
- **StressTensor.ts**：应力张量计算核心逻辑
- **GeomechanicsSolver.ts**：地质力学求解器，实现弹性变形和粘滑运动
- **TimeStepper.ts**：时间步进控制器

### 3.2 GPU粒子系统模块 (`src/gpu/`)
- **ParticleSystem.ts**：粒子系统管理
- **TransformFeedback.ts**：WebGL2 Transform Feedback封装
- **Shaders.ts**：顶点/片元/变换反馈着色器
- **GPUBuffer.ts**：GPU缓冲区管理

### 3.3 3D场景模块 (`src/scene/`)
- **SceneSetup.tsx**：Three.js场景初始化
- **FaultParticles.tsx**：断层粒子渲染组件
- **FaultLines.tsx**：断层剖面线组件
- **Controls.tsx**：相机轨道控制

### 3.4 用户交互模块 (`src/components/`)
- **TimeSlider.tsx**：时间轴滑块组件
- **ControlPanel.tsx**：控制面板
- **InfoPanel.tsx**：信息显示面板
- **TopBar.tsx**：顶部控制栏

### 3.5 状态管理 (`src/store/`)
- **useSimulationStore.ts**：仿真状态管理
- **useUIStore.ts**：UI状态管理

## 4. 路由定义

| 路由 | 用途 |
|-------|---------|
| / | 主页面，3D仿真场景 |

## 5. 核心数据结构

### 5.1 粒子数据结构
```typescript
interface ParticleData {
  position: Float32Array;    // x, y, z 位置
  velocity: Float32Array;    // vx, vy, vz 速度
  stress: Float32Array;      // s1, s2, s3 主应力
  displacement: Float32Array; // 累积位移
  color: Float32Array;       // r, g, b 颜色
}
```

### 5.2 应力张量结构
```typescript
interface StressTensor {
  xx: number;  // x方向正应力
  yy: number;  // y方向正应力
  zz: number;  // z方向正应力
  xy: number;  // xy剪应力
  xz: number;  // xz剪应力
  yz: number;  // yz剪应力
}
```

### 5.3 断层参数结构
```typescript
interface FaultParams {
  length: number;           // 断层长度 (km)
  depth: number;            // 断层深度 (km)
  strike: number;           // 走向角度
  dip: number;              // 倾角
  slipRate: number;         // 滑动速率 (mm/year)
  rigidity: number;         // 岩石刚度
  frictionCoeff: number;    // 摩擦系数
  porePressure: number;     // 孔隙压力
}
```

## 6. 着色器设计

### 6.1 Transform Feedback顶点着色器
```glsl
#version 300 es
precision highp float;

in vec3 a_position;
in vec3 a_velocity;
in vec3 a_stress;

out vec3 v_position;
out vec3 v_velocity;
out vec3 v_stress;

uniform float u_timeStep;
uniform float u_year;
uniform vec3 u_faultCenter;
uniform float u_faultLength;
uniform float u_slipRate;

void main() {
    // 计算到断层的距离
    float distToFault = abs(a_position.x);
    float depthFactor = 1.0 - abs(a_position.y) / 50.0;
    
    // 弹性变形累积
    float elasticStrain = u_year * u_slipRate * 0.001;
    float slipFactor = exp(-distToFault / 20.0) * max(0.0, depthFactor);
    
    // 粘滑运动模拟（周期性地震）
    float earthquakeCycle = sin(u_year * 0.02) * 0.5 + 0.5;
    float suddenSlip = step(0.95, earthquakeCycle) * 5.0;
    
    // 更新位置
    vec3 displacement = vec3(
        elasticStrain * slipFactor + suddenSlip * slipFactor,
        a_stress.y * 0.01 * slipFactor,
        0.0
    );
    
    v_position = a_position + displacement * u_timeStep;
    v_velocity = displacement / u_timeStep;
    v_stress = a_stress + vec3(slipFactor * 0.1, 0.0, 0.0);
    
    gl_Position = vec4(v_position, 1.0);
}
```

### 6.2 渲染顶点着色器
```glsl
#version 300 es
precision highp float;

in vec3 a_position;
in vec3 a_stress;

out vec3 v_stress;
out float v_depth;

uniform mat4 u_modelViewMatrix;
uniform mat4 u_projectionMatrix;
uniform float u_particleSize;

void main() {
    v_stress = a_stress;
    v_depth = a_position.y;
    
    vec4 mvPosition = u_modelViewMatrix * vec4(a_position, 1.0);
    gl_PointSize = u_particleSize * (300.0 / -mvPosition.z);
    gl_Position = u_projectionMatrix * mvPosition;
}
```

### 6.3 渲染片元着色器
```glsl
#version 300 es
precision highp float;

in vec3 v_stress;
in float v_depth;

out vec4 fragColor;

uniform int u_colorMode;
uniform float u_stressMin;
uniform float u_stressMax;

// 颜色映射函数
vec3 inferno(float t) {
    t = clamp(t, 0.0, 1.0);
    return mix(
        mix(vec3(0.0, 0.0, 0.0), vec3(0.3, 0.1, 0.5), t * 2.0),
        mix(vec3(0.9, 0.3, 0.1), vec3(1.0, 1.0, 0.8), (t - 0.5) * 2.0),
        step(0.5, t)
    );
}

vec3 viridis(float t) {
    t = clamp(t, 0.0, 1.0);
    return vec3(
        0.2 + 0.6 * t,
        0.1 + 0.8 * (1.0 - abs(t - 0.5) * 2.0),
        0.5 - 0.3 * t
    );
}

void main() {
    // 圆形粒子
    vec2 coord = gl_PointCoord - vec2(0.5);
    float dist = length(coord);
    if (dist > 0.5) discard;
    
    // 计算应力大小
    float stressMag = length(v_stress);
    float t = (stressMag - u_stressMin) / (u_stressMax - u_stressMin);
    
    vec3 color;
    if (u_colorMode == 0) {
        color = inferno(t);
    } else if (u_colorMode == 1) {
        color = viridis(t);
    } else {
        // 深度颜色
        float depthT = clamp((v_depth + 50.0) / 100.0, 0.0, 1.0);
        color = mix(vec3(0.1, 0.3, 0.6), vec3(0.9, 0.4, 0.2), depthT);
    }
    
    // 粒子边缘软化和发光
    float alpha = smoothstep(0.5, 0.0, dist);
    vec3 glow = color * (1.0 + smoothstep(0.3, 0.0, dist) * 2.0);
    
    fragColor = vec4(glow, alpha * 0.9);
}
```

## 7. 性能优化策略

1. **GPU粒子更新**：使用WebGL2 Transform Feedback避免CPU-GPU数据往返
2. **双缓冲区**：ping-pong缓冲区技术实现粒子状态迭代
3. **BufferGeometry**：使用TypedArray直接操作GPU缓冲区
4. **视锥体剔除**：只渲染可视范围内的粒子
5. **LOD策略**：根据距离动态调整粒子大小和数量
6. **WebWorker**：地质力学计算在Worker线程中进行，不阻塞UI
