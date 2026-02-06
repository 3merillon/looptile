// WebGL 2 renderer for water/lava GIF generator

import { vertexShader, fragmentShader } from './shaders.js';

export class Renderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.gl = canvas.getContext('webgl2', {
            preserveDrawingBuffer: true,
            antialias: false
        });

        if (!this.gl) {
            throw new Error('WebGL 2 not supported');
        }

        this.program = null;
        this.uniforms = {};
        this.animationId = null;
        this.startTime = performance.now();
        this.texture = null;

        // Default params
        this.params = {
            noiseType: 0,
            scale: 3.0,
            speed: 0.8,
            octaves: 3,
            lacunarity: 2.0,
            persistence: 0.5,
            distortion: 0.2,
            flowAngle: 0,
            flowSpeed: 0.0,
            brightness: 0.05,
            contrast: 1.3,
            showTiled: false,
            textureMode: false,
            texDistortion: 0.5,
            texScale: 2.0,
            texSpeed: 0.8,
            texOctaves: 2,
            colors: [
                { stop: 0.0, color: [0, 0.1, 0.2] },
                { stop: 0.3, color: [0, 0.2, 0.4] },
                { stop: 0.6, color: [0, 0.47, 0.67] },
                { stop: 0.85, color: [0.2, 0.8, 1.0] },
                { stop: 1.0, color: [0.8, 1.0, 1.0] },
            ]
        };

        this._init();
    }

    _init() {
        const gl = this.gl;

        // Compile shaders
        const vs = this._compileShader(gl.VERTEX_SHADER, vertexShader);
        const fs = this._compileShader(gl.FRAGMENT_SHADER, fragmentShader);

        // Link program
        this.program = gl.createProgram();
        gl.attachShader(this.program, vs);
        gl.attachShader(this.program, fs);
        gl.linkProgram(this.program);

        if (!gl.getProgramParameter(this.program, gl.LINK_STATUS)) {
            console.error('Program link error:', gl.getProgramInfoLog(this.program));
            return;
        }

        gl.useProgram(this.program);

        // Fullscreen quad
        const vertices = new Float32Array([-1,-1, 1,-1, -1,1, 1,1]);
        const buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);

        const posLoc = gl.getAttribLocation(this.program, 'a_position');
        gl.enableVertexAttribArray(posLoc);
        gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

        // Cache uniform locations
        const uniformNames = [
            'u_time', 'u_scale', 'u_speed', 'u_octaves', 'u_lacunarity',
            'u_persistence', 'u_distortion', 'u_flowAngle', 'u_flowSpeed',
            'u_brightness', 'u_contrast', 'u_noiseType', 'u_showTiled',
            'u_textureMode', 'u_texture', 'u_texDistortion', 'u_texScale',
            'u_texSpeed', 'u_texOctaves', 'u_colorCount'
        ];

        for (const name of uniformNames) {
            this.uniforms[name] = gl.getUniformLocation(this.program, name);
        }

        // Cache color/stop array uniform locations
        for (let i = 0; i < 5; i++) {
            this.uniforms[`u_colors[${i}]`] = gl.getUniformLocation(this.program, `u_colors[${i}]`);
            this.uniforms[`u_colorStops[${i}]`] = gl.getUniformLocation(this.program, `u_colorStops[${i}]`);
        }
    }

    _compileShader(type, source) {
        const gl = this.gl;
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);

        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
            console.error('Shader compile error:', gl.getShaderInfoLog(shader));
            console.error('Shader source:', source);
            return null;
        }

        return shader;
    }

    setParams(params) {
        Object.assign(this.params, params);
    }

    setTexture(image) {
        const gl = this.gl;

        if (this.texture) {
            gl.deleteTexture(this.texture);
        }

        this.texture = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, this.texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    }

    _setUniforms(time) {
        const gl = this.gl;
        const p = this.params;

        gl.uniform1f(this.uniforms.u_time, time);
        gl.uniform1f(this.uniforms.u_scale, p.scale);
        gl.uniform1f(this.uniforms.u_speed, p.speed);
        gl.uniform1f(this.uniforms.u_octaves, p.octaves);
        gl.uniform1f(this.uniforms.u_lacunarity, p.lacunarity);
        gl.uniform1f(this.uniforms.u_persistence, p.persistence);
        gl.uniform1f(this.uniforms.u_distortion, p.distortion);
        gl.uniform1f(this.uniforms.u_flowAngle, p.flowAngle * Math.PI / 180);
        gl.uniform1f(this.uniforms.u_flowSpeed, p.flowSpeed);
        gl.uniform1f(this.uniforms.u_brightness, p.brightness);
        gl.uniform1f(this.uniforms.u_contrast, p.contrast);
        gl.uniform1i(this.uniforms.u_noiseType, p.noiseType);
        gl.uniform1i(this.uniforms.u_showTiled, p.showTiled ? 1 : 0);
        gl.uniform1i(this.uniforms.u_textureMode, p.textureMode ? 1 : 0);
        gl.uniform1f(this.uniforms.u_texDistortion, p.texDistortion);
        gl.uniform1f(this.uniforms.u_texScale, p.texScale || 2.0);
        gl.uniform1f(this.uniforms.u_texSpeed, p.texSpeed || 0.8);
        gl.uniform1f(this.uniforms.u_texOctaves, p.texOctaves || 2.0);

        // Colors
        const colors = p.colors || [];
        gl.uniform1i(this.uniforms.u_colorCount, colors.length);

        for (let i = 0; i < 5; i++) {
            if (i < colors.length) {
                gl.uniform3fv(this.uniforms[`u_colors[${i}]`], colors[i].color);
                gl.uniform1f(this.uniforms[`u_colorStops[${i}]`], colors[i].stop);
            }
        }

        // Texture
        if (p.textureMode && this.texture) {
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, this.texture);
            gl.uniform1i(this.uniforms.u_texture, 0);
        }
    }

    // Render a single frame at normalized time t (0..1)
    renderFrame(t) {
        const gl = this.gl;
        gl.viewport(0, 0, this.canvas.width, this.canvas.height);
        this._setUniforms(t);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    // Start the live preview animation loop
    startPreview() {
        this.startTime = performance.now();
        const loop = () => {
            const elapsed = (performance.now() - this.startTime) / 1000;
            // Normalize time to 0..1 loop based on speed
            const loopDuration = 4.0; // seconds for one full loop
            const t = (elapsed / loopDuration) % 1.0;
            this.renderFrame(t);
            this.animationId = requestAnimationFrame(loop);
        };
        loop();
    }

    stopPreview() {
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
    }

    // Render all frames for export
    renderFrames(frameCount, width, height) {
        const gl = this.gl;

        // Resize canvas to export size
        const prevWidth = this.canvas.width;
        const prevHeight = this.canvas.height;
        this.canvas.width = width;
        this.canvas.height = height;

        const frames = [];

        for (let i = 0; i < frameCount; i++) {
            const t = i / frameCount; // 0..1 normalized, loops back
            this.renderFrame(t);

            // Read pixels
            const pixels = new Uint8Array(width * height * 4);
            gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);

            // WebGL reads bottom-up, flip vertically
            const flipped = new Uint8Array(width * height * 4);
            for (let y = 0; y < height; y++) {
                const srcRow = (height - 1 - y) * width * 4;
                const dstRow = y * width * 4;
                flipped.set(pixels.subarray(srcRow, srcRow + width * 4), dstRow);
            }

            frames.push(flipped);
        }

        // Restore preview size
        this.canvas.width = prevWidth;
        this.canvas.height = prevHeight;

        return frames;
    }

    resize(width, height) {
        this.canvas.width = width;
        this.canvas.height = height;
    }

    destroy() {
        this.stopPreview();
        if (this.texture) {
            this.gl.deleteTexture(this.texture);
        }
    }
}
