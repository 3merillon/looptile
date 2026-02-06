// GIF export module using gif.js

export class GifExporter {
    constructor() {
        this.encoding = false;
    }

    /**
     * Export frames as a GIF
     * @param {Uint8Array[]} frames - Array of RGBA pixel data arrays
     * @param {number} width - Frame width
     * @param {number} height - Frame height
     * @param {number} fps - Frames per second
     * @param {function} onProgress - Progress callback (0..1)
     * @returns {Promise<Blob>} GIF blob
     */
    async exportGif(frames, width, height, fps, onProgress) {
        if (this.encoding) {
            throw new Error('Already encoding');
        }

        this.encoding = true;

        return new Promise((resolve, reject) => {
            const gif = new GIF({
                workers: 4,
                quality: 10,
                width: width,
                height: height,
                workerScript: './lib/gif.worker.js',
                repeat: 0 // loop forever
            });

            const delay = Math.round(1000 / fps);

            // Create a temporary canvas to convert pixel data to ImageData
            const tempCanvas = document.createElement('canvas');
            tempCanvas.width = width;
            tempCanvas.height = height;
            const ctx = tempCanvas.getContext('2d');

            for (const frameData of frames) {
                const imageData = ctx.createImageData(width, height);
                imageData.data.set(frameData);
                ctx.putImageData(imageData, 0, 0);
                gif.addFrame(ctx, { copy: true, delay: delay });
            }

            gif.on('progress', (p) => {
                if (onProgress) onProgress(p);
            });

            gif.on('finished', (blob) => {
                this.encoding = false;
                resolve(blob);
            });

            gif.on('error', (err) => {
                this.encoding = false;
                reject(err);
            });

            gif.render();
        });
    }

    /**
     * Export frames as a spritesheet PNG
     * @param {Uint8Array[]} frames - Array of RGBA pixel data arrays
     * @param {number} width - Frame width
     * @param {number} height - Frame height
     * @returns {Promise<Blob>} PNG blob
     */
    async exportSpritesheet(frames, width, height) {
        const cols = Math.ceil(Math.sqrt(frames.length));
        const rows = Math.ceil(frames.length / cols);

        const canvas = document.createElement('canvas');
        canvas.width = width * cols;
        canvas.height = height * rows;
        const ctx = canvas.getContext('2d');

        for (let i = 0; i < frames.length; i++) {
            const col = i % cols;
            const row = Math.floor(i / cols);
            const imageData = ctx.createImageData(width, height);
            imageData.data.set(frames[i]);
            ctx.putImageData(imageData, col * width, row * height);
        }

        return new Promise((resolve) => {
            canvas.toBlob(resolve, 'image/png');
        });
    }

    /**
     * Export frames as MP4 or WebM video using MediaRecorder
     * @param {Uint8Array[]} frames - Array of RGBA pixel data arrays
     * @param {number} width - Frame width
     * @param {number} height - Frame height
     * @param {number} fps - Frames per second
     * @param {'mp4'|'webm'} format - Video format
     * @param {function} onProgress - Progress callback (0..1)
     * @returns {Promise<Blob>} Video blob
     */
    async exportVideo(frames, width, height, fps, format, onProgress) {
        if (this.encoding) {
            throw new Error('Already encoding');
        }

        const mimeOptions = format === 'mp4'
            ? ['video/mp4', 'video/mp4;codecs=avc1']
            : ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];

        const mimeType = mimeOptions.find(m => MediaRecorder.isTypeSupported(m));
        if (!mimeType) {
            throw new Error(
                `${format.toUpperCase()} recording is not supported in this browser. ` +
                (format === 'mp4' ? 'Try WebM instead, or use Chrome/Safari.' : 'Try a Chromium-based browser.')
            );
        }

        this.encoding = true;

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');

        const stream = canvas.captureStream(0);
        const track = stream.getVideoTracks()[0];

        const recorder = new MediaRecorder(stream, {
            mimeType,
            videoBitsPerSecond: 8_000_000
        });

        const chunks = [];
        recorder.ondataavailable = (e) => {
            if (e.data.size > 0) chunks.push(e.data);
        };

        return new Promise((resolve, reject) => {
            recorder.onerror = (e) => {
                this.encoding = false;
                reject(e.error || new Error('Recording failed'));
            };

            recorder.onstop = () => {
                this.encoding = false;
                resolve(new Blob(chunks, { type: mimeType }));
            };

            recorder.start();

            let i = 0;
            const frameDelay = 1000 / fps;

            const drawNext = () => {
                if (i >= frames.length) {
                    recorder.stop();
                    return;
                }

                const imageData = ctx.createImageData(width, height);
                imageData.data.set(frames[i]);
                ctx.putImageData(imageData, 0, 0);

                if (track.requestFrame) {
                    track.requestFrame();
                }

                if (onProgress) onProgress((i + 1) / frames.length);
                i++;
                setTimeout(drawNext, frameDelay);
            };

            drawNext();
        });
    }

    /**
     * Trigger download of a blob
     */
    static download(blob, filename) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }
}
