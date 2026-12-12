import { useEffect, useRef } from "react";

type Tone = "purple" | "ember" | "rose" | "night";

const PALETTES: Record<Tone, [string, string, string]> = {
  purple: ["#16002e", "#7101ff", "#c084ff"],
  ember: ["#1c0500", "#ff5c00", "#ffb36e"],
  rose: ["#1a0006", "#a2040c", "#ff8a6b"],
  night: ["#010101", "#432772", "#7101ff"],
};

const VERTEX = `
attribute vec2 a_position;
void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

const FRAGMENT = `
precision mediump float;

uniform vec2 u_resolution;
uniform float u_time;
uniform vec3 u_deep;
uniform vec3 u_mid;
uniform vec3 u_high;
uniform float u_intensity;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
  float value = 0.0;
  float amplitude = 0.5;
  for (int i = 0; i < 5; i++) {
    value += amplitude * noise(p);
    p = p * 2.02 + 13.7;
    amplitude *= 0.5;
  }
  return value;
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution.xy;
  vec2 p = (uv - 0.5) * vec2(u_resolution.x / max(u_resolution.y, 1.0), 1.0);
  float t = u_time * 0.055;

  float first = fbm(p * 1.55 + vec2(t, -t * 0.72));
  float second = fbm(p * 2.8 + vec2(-t * 0.55, t * 0.44) + first * 1.35);

  vec3 color = u_deep * 0.78;
  color += u_mid * smoothstep(0.42, 0.96, first) * 0.36;
  color = mix(color, u_high, smoothstep(0.62, 0.99, second) * 0.34);

  float glow = exp(-length(p - vec2(0.18, 0.0)) * 1.55);
  color += u_mid * glow * 0.56;
  color *= 0.24 + 0.78 * glow;
  color += u_high * 0.015;
  color *= u_intensity;

  float grain = (hash(gl_FragCoord.xy) - 0.5) * 0.028;
  gl_FragColor = vec4(color + grain, 1.0);
}
`;

function compile(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function rgb(color: string): [number, number, number] {
  const hex = color.replace("#", "");
  return [
    parseInt(hex.slice(0, 2), 16) / 255,
    parseInt(hex.slice(2, 4), 16) / 255,
    parseInt(hex.slice(4, 6), 16) / 255,
  ];
}

export function Aurora({
  tone = "purple",
  speed = 1,
  intensity = 1,
  className = "",
}: {
  tone?: Tone;
  speed?: number;
  intensity?: number;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl", {
      antialias: false,
      alpha: false,
      powerPreference: "low-power",
    });
    if (!gl) {
      canvas.dataset.fallback = "true";
      return;
    }

    const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
    const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
    if (!vertex || !fragment) {
      canvas.dataset.fallback = "true";
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      canvas.dataset.fallback = "true";
      return;
    }
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      canvas.dataset.fallback = "true";
      return;
    }
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, "a_position");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    const uniforms = {
      resolution: gl.getUniformLocation(program, "u_resolution"),
      time: gl.getUniformLocation(program, "u_time"),
      deep: gl.getUniformLocation(program, "u_deep"),
      mid: gl.getUniformLocation(program, "u_mid"),
      high: gl.getUniformLocation(program, "u_high"),
      intensity: gl.getUniformLocation(program, "u_intensity"),
    };

    const palette = PALETTES[tone] ?? PALETTES.purple;
    gl.uniform3fv(uniforms.deep, rgb(palette[0]));
    gl.uniform3fv(uniforms.mid, rgb(palette[1]));
    gl.uniform3fv(uniforms.high, rgb(palette[2]));
    gl.uniform1f(uniforms.intensity, intensity);

    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const start = performance.now();
    let frame = 0;
    let running = true;

    const surface: HTMLCanvasElement = canvas;
    const context: WebGLRenderingContext = gl;

    function resize() {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      const width = Math.max(1, Math.floor(surface.clientWidth * ratio));
      const height = Math.max(1, Math.floor(surface.clientHeight * ratio));
      if (surface.width !== width || surface.height !== height) {
        surface.width = width;
        surface.height = height;
        context.viewport(0, 0, width, height);
        context.uniform2f(uniforms.resolution, width, height);
      }
    }

    function draw() {
      if (!running) return;
      resize();
      context.uniform2f(uniforms.resolution, surface.width, surface.height);
      const seconds = reduce ? 0 : ((performance.now() - start) / 1000) * speed;
      context.uniform1f(uniforms.time, seconds);
      context.drawArrays(context.TRIANGLES, 0, 3);
      if (!reduce) frame = requestAnimationFrame(draw);
    }

    function onVisibility() {
      if (document.hidden) {
        running = false;
        cancelAnimationFrame(frame);
      } else {
        running = true;
        frame = requestAnimationFrame(draw);
      }
    }

    // Resizing clears the canvas. Static backgrounds need one fresh frame.
    const onResize = reduce ? draw : resize;
    draw();
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      running = false;
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibility);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
    };
  }, [tone, speed, intensity]);

  return (
    <canvas
      ref={canvasRef}
      className={`aurora ${className}`.trim()}
      aria-hidden="true"
      data-tone={tone}
    />
  );
}
