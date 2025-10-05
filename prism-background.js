class PrismBackground {
  constructor(container, options = {}) {
    this.container = container;
    this.options = {
      height: options.height || 3.5,
      baseWidth: options.baseWidth || 5.5,
      animationType: options.animationType || "rotate",
      glow: options.glow || 1,
      noise: options.noise || 0.5,
      scale: options.scale || 3.6,
      hueShift: options.hueShift || 0,
      colorFrequency: options.colorFrequency || 1,
      timeScale: options.timeScale || 0.5,
      ...options,
    };

    this.init();
  }

  init() {
    // Create canvas
    this.canvas = document.createElement("canvas");
    this.canvas.style.position = "absolute";
    this.canvas.style.top = "0";
    this.canvas.style.left = "0";
    this.canvas.style.width = "100%";
    this.canvas.style.height = "100%";
    this.canvas.style.zIndex = "-1";

    this.container.appendChild(this.canvas);

    // Get WebGL context
    this.gl =
      this.canvas.getContext("webgl") ||
      this.canvas.getContext("experimental-webgl");
    if (!this.gl) {
      console.warn("WebGL not supported, falling back to CSS background");
      this.fallbackBackground();
      return;
    }

    this.setupWebGL();
    this.setupShaders();
    this.setupUniforms();
    this.setupEventListeners();
    this.resize();
    this.startAnimation();
  }

  fallbackBackground() {
    // Fallback to animated CSS gradient
    this.canvas.remove();
    this.container.style.background = `
      linear-gradient(45deg, 
        hsl(${this.options.hueShift}, 70%, 20%) 0%,
        hsl(${this.options.hueShift + 60}, 60%, 15%) 25%,
        hsl(${this.options.hueShift + 120}, 80%, 25%) 50%,
        hsl(${this.options.hueShift + 180}, 70%, 20%) 75%,
        hsl(${this.options.hueShift + 240}, 60%, 15%) 100%
      )
    `;
    this.container.style.backgroundSize = "400% 400%";
    this.container.style.animation = "gradientShift 8s ease infinite";

    // Add CSS animation
    if (!document.getElementById("prism-fallback-styles")) {
      const style = document.createElement("style");
      style.id = "prism-fallback-styles";
      style.textContent = `
        @keyframes gradientShift {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
      `;
      document.head.appendChild(style);
    }
  }

  setupWebGL() {
    const gl = this.gl;
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.clearColor(0, 0, 0, 1);
  }

  setupShaders() {
    const gl = this.gl;

    const vertexShaderSource = `
      attribute vec2 a_position;
      void main() {
        gl_Position = vec4(a_position, 0.0, 1.0);
      }
    `;

    const fragmentShaderSource = `
      precision highp float;
      uniform vec2 u_resolution;
      uniform float u_time;
      uniform float u_height;
      uniform float u_baseHalf;
      uniform float u_glow;
      uniform float u_noise;
      uniform float u_scale;
      uniform float u_hueShift;
      uniform float u_colorFreq;
      uniform float u_timeScale;

      vec4 tanh4(vec4 x) {
        vec4 e2x = exp(2.0 * x);
        return (e2x - 1.0) / (e2x + 1.0);
      }

      float rand(vec2 co) {
        return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453123);
      }

      float sdPyramid(vec3 p) {
        vec3 q = vec3(abs(p.x) / u_baseHalf, abs(p.y) / u_height, abs(p.z) / u_baseHalf);
        float m = q.x + q.y + q.z - 1.0;
        return m * min(u_baseHalf, u_height) * 0.5773502691896258;
      }

      mat3 rotationY(float angle) {
        float c = cos(angle);
        float s = sin(angle);
        return mat3(c, 0, s, 0, 1, 0, -s, 0, c);
      }

      mat3 rotationX(float angle) {
        float c = cos(angle);
        float s = sin(angle);
        return mat3(1, 0, 0, 0, c, -s, 0, s, c);
      }

      vec3 hueShift(vec3 color, float shift) {
        const vec3 k = vec3(0.57735, 0.57735, 0.57735);
        float cosAngle = cos(shift);
        return vec3(color * cosAngle + cross(k, color) * sin(shift) + k * dot(k, color) * (1.0 - cosAngle));
      }

      void main() {
        vec2 uv = (gl_FragCoord.xy - 0.5 * u_resolution.xy) / (u_resolution.y * 0.1 * u_scale);
        float z = 5.0;
        float d = 0.0;
        vec3 p;
        vec4 o = vec4(0.0);
        
        float time = u_time * u_timeScale;
        mat3 rot = rotationY(time * 0.5) * rotationX(sin(time * 0.3) * 0.6);
        
        for (int i = 0; i < 80; i++) {
          p = vec3(uv, z);
          p = rot * p;
          p.y += u_height * 0.25;
          
          d = 0.1 + 0.2 * abs(max(sdPyramid(p), -p.y));
          z -= d;
          
          o += (sin((p.y + z) * u_colorFreq + vec4(0.0, 1.0, 2.0, 3.0)) + 1.0) / d;
        }
        
        o = tanh4(o * o * u_glow / 1e5);
        vec3 col = o.rgb;
        
        // Add noise
        float n = rand(gl_FragCoord.xy + vec2(u_time));
        col += (n - 0.5) * u_noise;
        
        col = clamp(col, 0.0, 1.0);
        
        // Apply hue shift
        if (abs(u_hueShift) > 0.0001) {
          col = hueShift(col, u_hueShift);
        }
        
        gl_FragColor = vec4(col, 1.0);
      }
    `;

    this.program = this.createProgram(vertexShaderSource, fragmentShaderSource);

    // Create geometry (full screen quad)
    const positions = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);

    this.positionBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.positionBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);
  }

  createProgram(vertexSource, fragmentSource) {
    const gl = this.gl;

    const vertexShader = this.createShader(gl.VERTEX_SHADER, vertexSource);
    const fragmentShader = this.createShader(
      gl.FRAGMENT_SHADER,
      fragmentSource
    );

    const program = gl.createProgram();
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error("Program link error:", gl.getProgramInfoLog(program));
      return null;
    }

    return program;
  }

  createShader(type, source) {
    const gl = this.gl;
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);

    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.error("Shader compile error:", gl.getShaderInfoLog(shader));
      return null;
    }

    return shader;
  }

  setupUniforms() {
    const gl = this.gl;
    gl.useProgram(this.program);

    this.uniforms = {
      u_resolution: gl.getUniformLocation(this.program, "u_resolution"),
      u_time: gl.getUniformLocation(this.program, "u_time"),
      u_height: gl.getUniformLocation(this.program, "u_height"),
      u_baseHalf: gl.getUniformLocation(this.program, "u_baseHalf"),
      u_glow: gl.getUniformLocation(this.program, "u_glow"),
      u_noise: gl.getUniformLocation(this.program, "u_noise"),
      u_scale: gl.getUniformLocation(this.program, "u_scale"),
      u_hueShift: gl.getUniformLocation(this.program, "u_hueShift"),
      u_colorFreq: gl.getUniformLocation(this.program, "u_colorFreq"),
      u_timeScale: gl.getUniformLocation(this.program, "u_timeScale"),
    };

    // Set initial uniform values
    gl.uniform1f(this.uniforms.u_height, this.options.height);
    gl.uniform1f(this.uniforms.u_baseHalf, this.options.baseWidth * 0.5);
    gl.uniform1f(this.uniforms.u_glow, this.options.glow);
    gl.uniform1f(this.uniforms.u_noise, this.options.noise);
    gl.uniform1f(this.uniforms.u_scale, this.options.scale);
    gl.uniform1f(this.uniforms.u_hueShift, this.options.hueShift);
    gl.uniform1f(this.uniforms.u_colorFreq, this.options.colorFrequency);
    gl.uniform1f(this.uniforms.u_timeScale, this.options.timeScale);
  }

  setupEventListeners() {
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.container);
  }

  resize() {
    const rect = this.container.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);

    this.canvas.width = rect.width * dpr;
    this.canvas.height = rect.height * dpr;
    this.canvas.style.width = rect.width + "px";
    this.canvas.style.height = rect.height + "px";

    if (this.gl) {
      this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      this.gl.uniform2f(
        this.uniforms.u_resolution,
        this.canvas.width,
        this.canvas.height
      );
    }
  }

  startAnimation() {
    if (!this.gl) return;

    const startTime = performance.now();

    const animate = (currentTime) => {
      const time = (currentTime - startTime) * 0.001;

      const gl = this.gl;
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.useProgram(this.program);
      gl.uniform1f(this.uniforms.u_time, time);

      // Bind position attribute
      const positionAttribute = gl.getAttribLocation(
        this.program,
        "a_position"
      );
      gl.bindBuffer(gl.ARRAY_BUFFER, this.positionBuffer);
      gl.enableVertexAttribArray(positionAttribute);
      gl.vertexAttribPointer(positionAttribute, 2, gl.FLOAT, false, 0, 0);

      // Draw
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      this.animationFrame = requestAnimationFrame(animate);
    };

    this.animationFrame = requestAnimationFrame(animate);
  }

  destroy() {
    if (this.animationFrame) {
      cancelAnimationFrame(this.animationFrame);
    }
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
    }
    if (this.canvas && this.canvas.parentNode) {
      this.canvas.parentNode.removeChild(this.canvas);
    }
  }
}
