// Built-in presets for water/lava GIF generator

export const presets = {
    'ocean-caustics': {
        name: 'Ocean Caustics',
        noiseType: 2, // caustics
        scale: 3.0,
        speed: 0.8,
        octaves: 3,
        lacunarity: 2.0,
        persistence: 0.5,
        distortion: 0.2,
        flowAngle: 0,
        flowSpeed: 0,
        brightness: 0.05,
        contrast: 1.3,
        colors: [
            { stop: 0.0, color: '#001a33' },
            { stop: 0.3, color: '#003366' },
            { stop: 0.6, color: '#0077aa' },
            { stop: 0.85, color: '#33ccff' },
            { stop: 1.0, color: '#ccffff' },
        ]
    },
    'shallow-water': {
        name: 'Shallow Water',
        noiseType: 2,
        scale: 4.0,
        speed: 1.25,
        octaves: 2,
        lacunarity: 2.5,
        persistence: 0.5,
        distortion: 0.15,
        flowAngle: 45,
        flowSpeed: 1,
        brightness: 0.1,
        contrast: 1.1,
        colors: [
            { stop: 0.0, color: '#0a3d2a' },
            { stop: 0.3, color: '#1a7050' },
            { stop: 0.6, color: '#40bb88' },
            { stop: 0.85, color: '#90eecc' },
            { stop: 1.0, color: '#eefffa' },
        ]
    },
    'deep-ocean': {
        name: 'Deep Ocean',
        noiseType: 0, // simplex
        scale: 2.0,
        speed: 1.1,
        octaves: 4,
        lacunarity: 2.5,
        persistence: 0.6,
        distortion: 0.3,
        flowAngle: 180,
        flowSpeed: 1,
        brightness: -0.1,
        contrast: 1.2,
        colors: [
            { stop: 0.0, color: '#000814' },
            { stop: 0.3, color: '#001d3d' },
            { stop: 0.6, color: '#003566' },
            { stop: 0.85, color: '#005588' },
            { stop: 1.0, color: '#1177aa' },
        ]
    },
    'lava-flow': {
        name: 'Lava Flow',
        noiseType: 3, // ridged
        scale: 2.5,
        speed: 0.3,
        octaves: 4,
        lacunarity: 2.0,
        persistence: 0.55,
        distortion: 0.4,
        flowAngle: 270,
        flowSpeed: 1,
        brightness: 0.0,
        contrast: 1.4,
        colors: [
            { stop: 0.0, color: '#1a0000' },
            { stop: 0.25, color: '#4d0000' },
            { stop: 0.5, color: '#cc2200' },
            { stop: 0.75, color: '#ff6600' },
            { stop: 1.0, color: '#ffcc00' },
        ]
    },
    'acid-pool': {
        name: 'Acid Pool',
        noiseType: 2,
        scale: 3.5,
        speed: 0.7,
        octaves: 3,
        lacunarity: 2.0,
        persistence: 0.5,
        distortion: 0.25,
        flowAngle: 0,
        flowSpeed: 0,
        brightness: 0.05,
        contrast: 1.2,
        colors: [
            { stop: 0.0, color: '#0a1a00' },
            { stop: 0.25, color: '#1a4d00' },
            { stop: 0.7, color: '#33cc00' },
            { stop: 0.8, color: '#88ff33' },
            { stop: 0.9, color: '#ffffff' },
        ]
    },
    'dark-water': {
        name: 'Dark Water',
        noiseType: 0,
        scale: 2.0,
        speed: 0.5,
        octaves: 5,
        lacunarity: 2.0,
        persistence: 0.5,
        distortion: 0.5,
        flowAngle: 90,
        flowSpeed: 1,
        brightness: -0.05,
        contrast: 1.0,
        colors: [
            { stop: 0.0, color: '#050510' },
            { stop: 0.3, color: '#101030' },
            { stop: 0.6, color: '#202050' },
            { stop: 0.8, color: '#303070' },
            { stop: 1.0, color: '#4444aa' },
        ]
    },
    'magma': {
        name: 'Magma',
        noiseType: 1, // worley
        scale: 4.0,
        speed: 1.5,
        octaves: 2,
        lacunarity: 2.0,
        persistence: 0.5,
        distortion: 0.3,
        flowAngle: 0,
        flowSpeed: 0,
        brightness: 0.0,
        contrast: 1.5,
        colors: [
            { stop: 0.0, color: '#ffdd00' },
            { stop: 0.2, color: '#ff8800' },
            { stop: 0.63, color: '#cc2200' },
            { stop: 0.75, color: '#660000' },
            { stop: 1.0, color: '#1a0000' },
        ]
    },
    'plasma': {
        name: 'Plasma',
        noiseType: 0,
        scale: 2.5,
        speed: 3.0,
        octaves: 3,
        lacunarity: 2.5,
        persistence: 1.0,
        distortion: 2.0,
        flowAngle: 0,
        flowSpeed: 0,
        brightness: 0.05,
        contrast: 1.3,
        colors: [
            { stop: 0.0, color: '#0d0033' },
            { stop: 0.25, color: '#6600aa' },
            { stop: 0.5, color: '#ff0066' },
            { stop: 0.75, color: '#ff9900' },
            { stop: 1.0, color: '#ffff66' },
        ]
    }
};

export const defaultPreset = 'ocean-caustics';
