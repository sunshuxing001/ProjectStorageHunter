// Raster playback only. Art comes from the reviewed delivery; geometry below
// controls clipping, hit testing and placement rather than drawing substitute art.
const Art = {
    images: new Map(),
    ready: false,
    pending: new Map(),
    load(id) {
        if (this.images.has(id)) return Promise.resolve(this.images.get(id));
        if (this.pending.has(id)) return this.pending.get(id);
        const job = GENERATED_ART[id];
        if (!job) return Promise.reject(new Error('Unknown art: '+id));
        const img = new Image();img.src = job.src;
        const promise = img.decode().then(() => {this.images.set(id,img);return img;}).finally(()=>this.pending.delete(id));
        this.pending.set(id,promise);return promise;
    },
    async preload(onProgress, ids = Object.keys(GENERATED_ART)) {
        let loaded = 0;
        // Limit concurrent decodes; surface layers outside the current haul stay encoded.
        const queue=[...ids];
        await Promise.all(Array.from({length:Math.min(4,queue.length)},async()=>{
            while(queue.length){const id=queue.shift();await this.load(id);onProgress?.(++loaded,ids.length);}
        }));
        this.ready = true;
    },
    bootIds() {
        return Object.keys(GENERATED_ART).filter(id=>!/^relic\..+\.(mud|corrosion)$/.test(id) || id.startsWith('relic.mechanic.'));
    },
    async surfaces(key) {
        await Promise.all(['clean','mud','corrosion'].map(kind=>this.load(`relic.${key}.${kind}`)));
    },
    releaseOtherSurfaces(key) {
        for (const id of this.images.keys()) {
            if (/^relic\..+\.(mud|corrosion)$/.test(id) && !id.startsWith(`relic.${key}.`)) this.images.delete(id);
        }
    },
    tag(id, cls = '') {
        return `<img class="art-cutout ${cls}" data-art="${id}" src="${GENERATED_ART[id].src}" alt="" draggable="false">`;
    },
    sprite(id, frame = 0, cls = '') {
        const a = GENERATED_ART[id].atlas;
        const n = Math.max(0, Math.min(a.count - 1, frame));
        const x = a.columns > 1 ? (n % a.columns) * 100 / (a.columns - 1) : 0;
        const y = a.rows > 1 ? Math.floor(n / a.columns) * 100 / (a.rows - 1) : 0;
        return `<span class="art-sprite ${cls}" data-art="${id}" data-frame="${n}" aria-hidden="true" style="background-image:url('${GENERATED_ART[id].src}');background-size:${a.columns * 100}% ${a.rows * 100}%;background-position:${x}% ${y}%"></span>`;
    },
    frame(node, id, frame) {
        const a = GENERATED_ART[id] && GENERATED_ART[id].atlas;
        if (!node || !a) return;
        const n = Math.max(0, Math.min(a.count - 1, frame));
        if (node.dataset.art !== id) {
            node.dataset.art = id;
            node.style.backgroundImage = `url('${GENERATED_ART[id].src}')`;
            node.style.backgroundSize = `${a.columns * 100}% ${a.rows * 100}%`;
        }
        node.dataset.frame = n;
        node.style.backgroundPosition = `${a.columns > 1 ? n % a.columns * 100 / (a.columns - 1) : 0}% ${a.rows > 1 ? Math.floor(n / a.columns) * 100 / (a.rows - 1) : 0}%`;
    },
    draw(ctx, id, x, y, w, h = w, frame = 0, alpha = 1) {
        const im = this.images.get(id);
        if (!im || !ctx || w <= 0 || h <= 0 || alpha <= 0) return;
        const a = GENERATED_ART[id].atlas;
        ctx.save();
        ctx.globalAlpha *= alpha;
        if (a) {
            const n = Math.max(0, Math.min(a.count - 1, frame));
            const cw = im.naturalWidth / a.columns, ch = im.naturalHeight / a.rows;
            ctx.drawImage(im, n % a.columns * cw, Math.floor(n / a.columns) * ch, cw, ch, x, y, w, h);
        } else ctx.drawImage(im, x, y, w, h);
        ctx.restore();
    },
    animate(node, id, {loop = false, fps = 24, frames = null} = {}) {
        if (!node) return;
        const a = GENERATED_ART[id].atlas, sequence = frames || Array.from({length:a.count}, (_, i) => i);
        const start = performance.now();
        const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
        const tick = now => {
            if (!node.isConnected) return;
            const index = reduced ? 0 : Math.floor((now - start) * fps / 1000);
            this.frame(node, id, sequence[loop ? index % sequence.length : Math.min(index, sequence.length - 1)]);
            if (!reduced && (loop || index < sequence.length - 1)) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
    },
    burst(id, anchor, size = 160) {
        const layer = document.getElementById('fx-overlay-layer');
        if (!layer || !anchor || document.hidden) return;
        const r = anchor.getBoundingClientRect();
        if (!r.width || !r.height) return;
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 256;
        canvas.className = 'art-burst';
        canvas.dataset.art = id;
        Object.assign(canvas.style, {left:`${r.x+r.width/2}px`,top:`${r.y+r.height/2}px`,width:`${size}px`,height:`${size}px`});
        layer.appendChild(canvas);
        const ctx = canvas.getContext('2d'), a = GENERATED_ART[id].atlas, start = performance.now();
        const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
        const tick = now => {
            if (!canvas.isConnected) return;
            const frame = reduced ? Math.min(3, a.count-1) : Math.floor((now-start)*a.fps/1000);
            if (frame >= a.count) {canvas.remove();return;}
            ctx.clearRect(0,0,256,256);
            this.draw(ctx,id,0,0,256,256,frame);
            if (!reduced) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
        setTimeout(()=>canvas.remove(),1000);
    }
};
window.GeneratedArt = Art;
