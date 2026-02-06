// Main application logic for water/lava GIF generator

import { Renderer } from './renderer.js';
import { GifExporter } from './gif-export.js?v=2';
import { presets, defaultPreset } from './presets.js';

class App {
    constructor() {
        this.renderer = null;
        this.exporter = new GifExporter();
        this.currentPresetKey = null;

        this._initRenderer();
        this._initControls();
        this._loadPreset(defaultPreset);
        this.renderer.startPreview();
    }

    _initRenderer() {
        const canvas = document.getElementById('preview-canvas');
        this.renderer = new Renderer(canvas);
        this.renderer.resize(512, 512);
    }

    _initControls() {
        // Mode toggle
        this._on('mode-procedural', 'click', () => this._setMode(false));
        this._on('mode-texture', 'click', () => this._setMode(true));

        // Texture upload (click + drag and drop)
        this._on('texture-upload', 'change', (e) => this._handleTextureUpload(e));
        this._initDropZone();

        // Noise type
        this._on('noise-type', 'change', () => this._updateParams());

        // Sliders — bind each to update on input
        const sliders = [
            'scale', 'speed', 'octaves', 'lacunarity', 'persistence',
            'distortion', 'flow-angle', 'flow-speed', 'brightness', 'contrast',
            'tex-distortion', 'tex-scale', 'tex-speed', 'tex-octaves'
        ];

        for (const id of sliders) {
            this._on(id, 'input', () => this._updateParams());
        }

        // Tiled preview toggle
        this._on('show-tiled', 'change', () => this._updateParams());

        // Color preset
        this._on('color-preset', 'change', () => {
            const key = document.getElementById('color-preset').value;
            if (key && presets[key]) {
                this._applyColors(presets[key].colors);
                this._updateParams();
            }
        });

        // Individual color stop inputs
        for (let i = 0; i < 5; i++) {
            this._on(`color-${i}`, 'input', () => this._updateParams());
            this._on(`stop-${i}`, 'input', () => this._updateParams());
        }

        // Preset buttons
        this._on('preset-select', 'change', () => {
            const key = document.getElementById('preset-select').value;
            if (key) this._loadPreset(key);
        });

        // Export buttons
        this._on('export-gif', 'click', () => this._exportGif());
        this._on('export-webm', 'click', () => this._exportVideo('webm'));
        this._on('export-mp4', 'click', () => this._exportVideo('mp4'));
        this._on('export-spritesheet', 'click', () => this._exportSpritesheet());

        // Number inputs: typing a value syncs back to the range slider
        document.querySelectorAll('.control-row .val').forEach(input => {
            input.addEventListener('change', () => {
                const rangeId = input.id.replace('-val', '');
                const range = document.getElementById(rangeId);
                if (range) {
                    range.value = parseFloat(input.value) || 0;
                    this._updateParams();
                }
            });
        });

        // Toggle controls panel
        this._on('toggle-controls', 'click', () => {
            document.body.classList.toggle('controls-collapsed');
        });
        this._on('controls-backdrop', 'click', () => {
            document.body.classList.add('controls-collapsed');
        });
        // Auto-collapse on mobile
        if (window.innerWidth <= 768) {
            document.body.classList.add('controls-collapsed');
        }

        // Output size preset buttons
        this._on('size-preset', 'change', () => {
            const val = document.getElementById('size-preset').value;
            if (val) {
                document.getElementById('export-width').value = val;
                document.getElementById('export-height').value = val;
            }
        });
    }

    _on(id, event, handler) {
        const el = document.getElementById(id);
        if (el) el.addEventListener(event, handler);
    }

    _val(id) {
        const el = document.getElementById(id);
        if (!el) return 0;
        return el.type === 'checkbox' ? el.checked : parseFloat(el.value);
    }

    _setVal(id, value) {
        const el = document.getElementById(id);
        if (!el) return;
        if (el.type === 'checkbox') {
            el.checked = value;
        } else {
            el.value = value;
        }
        // Update displayed value for range inputs
        const display = document.getElementById(id + '-val');
        if (display) display.value = value;
    }

    _setMode(textureMode) {
        document.getElementById('mode-procedural').classList.toggle('active', !textureMode);
        document.getElementById('mode-texture').classList.toggle('active', textureMode);
        document.getElementById('procedural-controls').style.display = textureMode ? 'none' : '';
        document.getElementById('texture-controls').style.display = textureMode ? '' : 'none';
        document.getElementById('colors-section').style.display = textureMode ? 'none' : '';
        this.renderer.setParams({ textureMode });
    }

    _initDropZone() {
        const zone = document.getElementById('drop-zone');
        if (!zone) return;

        zone.addEventListener('click', () => {
            document.getElementById('texture-upload').click();
        });

        zone.addEventListener('dragover', (e) => {
            e.preventDefault();
            zone.classList.add('dragover');
        });

        zone.addEventListener('dragleave', () => {
            zone.classList.remove('dragover');
        });

        zone.addEventListener('drop', (e) => {
            e.preventDefault();
            zone.classList.remove('dragover');
            const file = e.dataTransfer.files[0];
            if (file && file.type.startsWith('image/')) {
                this._loadTextureFile(file);
            }
        });
    }

    _handleTextureUpload(e) {
        const file = e.target.files[0];
        if (!file) return;
        this._loadTextureFile(file);
    }

    _loadTextureFile(file) {
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
            this.renderer.setTexture(img);
            this.renderer.setParams({ textureMode: true });

            // Show preview thumbnail
            const preview = document.getElementById('drop-zone-preview');
            const content = document.getElementById('drop-zone-content');
            if (preview && content) {
                preview.src = url;
                preview.classList.remove('hidden');
                content.querySelector('p').textContent = file.name;
                content.querySelector('.drop-zone-hint').textContent =
                    `${img.naturalWidth} x ${img.naturalHeight}`;
            }
        };
        img.src = url;
    }

    _hexToRgb(hex) {
        const r = parseInt(hex.slice(1, 3), 16) / 255;
        const g = parseInt(hex.slice(3, 5), 16) / 255;
        const b = parseInt(hex.slice(5, 7), 16) / 255;
        return [r, g, b];
    }

    _rgbToHex(rgb) {
        const r = Math.round(rgb[0] * 255).toString(16).padStart(2, '0');
        const g = Math.round(rgb[1] * 255).toString(16).padStart(2, '0');
        const b = Math.round(rgb[2] * 255).toString(16).padStart(2, '0');
        return `#${r}${g}${b}`;
    }

    _getColors() {
        const colors = [];
        for (let i = 0; i < 5; i++) {
            const colorEl = document.getElementById(`color-${i}`);
            const stopEl = document.getElementById(`stop-${i}`);
            if (colorEl && stopEl) {
                colors.push({
                    stop: parseFloat(stopEl.value),
                    color: this._hexToRgb(colorEl.value)
                });
            }
        }
        return colors;
    }

    _applyColors(colors) {
        for (let i = 0; i < 5; i++) {
            if (i < colors.length) {
                const c = colors[i];
                document.getElementById(`color-${i}`).value = c.color;
                document.getElementById(`stop-${i}`).value = c.stop;
            }
        }
        this._updateGradientPreview();
    }

    _updateGradientPreview() {
        const el = document.getElementById('gradient-preview');
        if (!el) return;

        const stops = [];
        for (let i = 0; i < 5; i++) {
            const colorEl = document.getElementById(`color-${i}`);
            const stopEl = document.getElementById(`stop-${i}`);
            if (colorEl && stopEl) {
                stops.push(`${colorEl.value} ${parseFloat(stopEl.value) * 100}%`);
                // Update the stop value display
                const row = stopEl.closest('.color-row');
                if (row) {
                    const span = row.querySelector('.stop-val');
                    if (span) span.textContent = parseFloat(stopEl.value).toFixed(2);
                }
            }
        }
        el.style.background = `linear-gradient(to right, ${stops.join(', ')})`;
    }

    _updateParams() {
        const params = {
            noiseType: parseInt(document.getElementById('noise-type').value),
            scale: this._val('scale'),
            speed: this._val('speed'),
            octaves: this._val('octaves'),
            lacunarity: this._val('lacunarity'),
            persistence: this._val('persistence'),
            distortion: this._val('distortion'),
            flowAngle: this._val('flow-angle'),
            flowSpeed: this._val('flow-speed'),
            brightness: this._val('brightness'),
            contrast: this._val('contrast'),
            showTiled: this._val('show-tiled'),
            texDistortion: this._val('tex-distortion'),
            texScale: this._val('tex-scale'),
            texSpeed: this._val('tex-speed'),
            texOctaves: this._val('tex-octaves'),
            colors: this._getColors()
        };

        // Update value displays
        const displays = {
            'scale': params.scale, 'speed': params.speed, 'octaves': params.octaves,
            'lacunarity': params.lacunarity.toFixed(1), 'persistence': params.persistence.toFixed(2),
            'distortion': params.distortion.toFixed(2), 'flow-angle': params.flowAngle,
            'flow-speed': params.flowSpeed, 'brightness': params.brightness.toFixed(2),
            'contrast': params.contrast.toFixed(2), 'tex-distortion': params.texDistortion.toFixed(2),
            'tex-scale': params.texScale, 'tex-speed': params.texSpeed.toFixed(2),
            'tex-octaves': params.texOctaves
        };

        for (const [id, val] of Object.entries(displays)) {
            const el = document.getElementById(id + '-val');
            if (el) el.value = val;
        }

        this.renderer.setParams(params);
        this._updateGradientPreview();
    }

    _loadPreset(key) {
        const preset = presets[key];
        if (!preset) return;

        this.currentPresetKey = key;
        document.getElementById('preset-select').value = key;

        this._setVal('noise-type', preset.noiseType);
        this._setVal('scale', preset.scale);
        this._setVal('speed', preset.speed);
        this._setVal('octaves', preset.octaves);
        this._setVal('lacunarity', preset.lacunarity);
        this._setVal('persistence', preset.persistence);
        this._setVal('distortion', preset.distortion);
        this._setVal('flow-angle', preset.flowAngle);
        this._setVal('flow-speed', preset.flowSpeed);
        this._setVal('brightness', preset.brightness);
        this._setVal('contrast', preset.contrast);

        this._applyColors(preset.colors);
        this._setMode(false);
        this._updateParams();
    }

    async _exportGif() {
        const width = parseInt(document.getElementById('export-width').value) || 128;
        const height = parseInt(document.getElementById('export-height').value) || 128;
        const frameCount = parseInt(document.getElementById('export-frames').value) || 32;
        const fps = parseInt(document.getElementById('export-fps').value) || 15;

        const btn = document.getElementById('export-gif');
        const progressBar = document.getElementById('export-progress');
        const progressFill = document.getElementById('export-progress-fill');

        btn.disabled = true;
        btn.textContent = 'Rendering frames...';
        progressBar.style.display = 'block';

        // Small delay to let UI update
        await new Promise(r => setTimeout(r, 50));

        try {
            // Stop preview while rendering export frames
            this.renderer.stopPreview();

            // Render frames
            const frames = this.renderer.renderFrames(frameCount, width, height);

            btn.textContent = 'Encoding GIF...';

            // Encode GIF
            const blob = await this.exporter.exportGif(frames, width, height, fps, (p) => {
                progressFill.style.width = (p * 100) + '%';
            });

            // Download
            GifExporter.download(blob, 'water-animation.gif');
        } catch (err) {
            console.error('Export failed:', err);
            alert('Export failed: ' + err.message);
        } finally {
            btn.disabled = false;
            btn.textContent = 'Export GIF';
            progressBar.style.display = 'none';
            progressFill.style.width = '0%';

            // Restart preview at correct size
            this.renderer.resize(512, 512);
            this.renderer.startPreview();
        }
    }

    async _exportVideo(format) {
        const width = parseInt(document.getElementById('export-width').value) || 128;
        const height = parseInt(document.getElementById('export-height').value) || 128;
        const frameCount = parseInt(document.getElementById('export-frames').value) || 32;
        const fps = parseInt(document.getElementById('export-fps').value) || 15;

        const label = format.toUpperCase();
        const btn = document.getElementById(`export-${format}`);
        const progressBar = document.getElementById('export-progress');
        const progressFill = document.getElementById('export-progress-fill');

        btn.disabled = true;
        btn.textContent = 'Rendering frames...';
        progressBar.style.display = 'block';

        await new Promise(r => setTimeout(r, 50));

        try {
            this.renderer.stopPreview();
            const frames = this.renderer.renderFrames(frameCount, width, height);

            btn.textContent = `Encoding ${label}...`;

            const blob = await this.exporter.exportVideo(frames, width, height, fps, format, (p) => {
                progressFill.style.width = (p * 100) + '%';
            });

            GifExporter.download(blob, `looptile-animation.${format}`);
        } catch (err) {
            console.error('Export failed:', err);
            alert('Export failed: ' + err.message);
        } finally {
            btn.disabled = false;
            btn.textContent = `Export ${label}`;
            progressBar.style.display = 'none';
            progressFill.style.width = '0%';

            this.renderer.resize(512, 512);
            this.renderer.startPreview();
        }
    }

    async _exportSpritesheet() {
        const width = parseInt(document.getElementById('export-width').value) || 128;
        const height = parseInt(document.getElementById('export-height').value) || 128;
        const frameCount = parseInt(document.getElementById('export-frames').value) || 32;

        const btn = document.getElementById('export-spritesheet');
        btn.disabled = true;
        btn.textContent = 'Rendering...';

        await new Promise(r => setTimeout(r, 50));

        try {
            this.renderer.stopPreview();
            const frames = this.renderer.renderFrames(frameCount, width, height);
            const blob = await this.exporter.exportSpritesheet(frames, width, height);
            GifExporter.download(blob, 'water-spritesheet.png');
        } catch (err) {
            console.error('Export failed:', err);
            alert('Export failed: ' + err.message);
        } finally {
            btn.disabled = false;
            btn.textContent = 'Export Spritesheet';
            this.renderer.resize(512, 512);
            this.renderer.startPreview();
        }
    }
}

// Boot
window.addEventListener('DOMContentLoaded', () => {
    window.app = new App();
});
